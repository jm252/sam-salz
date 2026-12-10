document.addEventListener('DOMContentLoaded', () => {
  const yearEl = document.getElementById('current-year');
  if (yearEl) {
    yearEl.textContent = new Date().getFullYear();
  }

  // ===========================================================================
  // YouTube subscriber count — updates automatically.
  // To turn this on: paste your free YouTube Data API key between the quotes
  // below (replace the PASTE_... text). Nothing else needs to change.
  // If the key is missing or the request fails, the page simply keeps showing
  // the number that's already in index.html — so it can never look broken.
  // ===========================================================================
  const YOUTUBE_API_KEY = 'PASTE_YOUR_YOUTUBE_API_KEY_HERE';
  const YOUTUBE_HANDLE = 'SamSalz39'; // from youtube.com/@SamSalz39

  function formatFollowerCount(value) {
    const n = Number(value);
    if (!isFinite(n)) return null;
    if (n >= 1000000) return (n / 1000000).toFixed(1).replace(/\.0$/, '') + 'M';
    if (n >= 1000) return (n / 1000).toFixed(1).replace(/\.0$/, '') + 'K';
    return String(n);
  }

  // Adds up every platform's follower number and shows the combined total.
  // Each social card carries a data-count (its raw number); this sums them,
  // so the "Total Followers" figure is always correct — including after the
  // YouTube number updates itself live.
  function recalcTotalFollowers() {
    const totalEl = document.getElementById('total-followers');
    if (!totalEl) return;
    let total = 0;
    document.querySelectorAll('.social-card[data-count]').forEach(card => {
      const n = Number(card.getAttribute('data-count'));
      if (isFinite(n)) total += n;
    });
    const formatted = formatFollowerCount(total);
    if (formatted) totalEl.textContent = formatted;
  }

  recalcTotalFollowers();

  const ytCountEl = document.getElementById('youtube-count');
  if (
    ytCountEl &&
    YOUTUBE_API_KEY &&
    YOUTUBE_API_KEY !== 'PASTE_YOUR_YOUTUBE_API_KEY_HERE'
  ) {
    const ytUrl =
      'https://www.googleapis.com/youtube/v3/channels' +
      '?part=statistics&forHandle=' +
      encodeURIComponent(YOUTUBE_HANDLE) +
      '&key=' +
      encodeURIComponent(YOUTUBE_API_KEY);

    fetch(ytUrl)
      .then(response => response.json())
      .then(data => {
        const stats =
          data && data.items && data.items[0] && data.items[0].statistics;
        const formatted = stats && formatFollowerCount(stats.subscriberCount);
        if (formatted) {
          ytCountEl.textContent = formatted + ' Subscribers';
          const ytCard = ytCountEl.closest('.social-card');
          if (ytCard) ytCard.setAttribute('data-count', stats.subscriberCount);
          recalcTotalFollowers();
        }
      })
      .catch(err => {
        console.error('Could not load YouTube subscriber count:', err);
        // Leaves the existing number in place.
      });
  }

  // Scroll reveal animations
  const revealElements = document.querySelectorAll('[data-reveal]');
  if (revealElements.length > 0 && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.16 }
    );

    revealElements.forEach(el => {
      el.classList.add('reveal');
      observer.observe(el);
    });
  }

  // Impact-stats counters — tick up from 0 when scrolled into view.
  const statValues = document.querySelectorAll('.stat-value[data-target]');
  if (statValues.length > 0) {
    const reduceMotion =
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // Boxes with data-format="compact" show abbreviated (e.g. 1M, 500K).
    const formatStat = (el, value) => {
      if (el.getAttribute('data-format') === 'compact') {
        if (value >= 1000000) {
          const m = value / 1000000;
          return (Number.isInteger(m) ? m : m.toFixed(1)) + 'M';
        }
        if (value >= 1000) return Math.round(value / 1000) + 'K';
        return String(Math.round(value));
      }
      return Math.round(value).toLocaleString('en-US');
    };
    const runCount = el => {
      const target = parseInt(el.getAttribute('data-target'), 10) || 0;
      const suffix = el.getAttribute('data-suffix') || '';
      if (reduceMotion) {
        el.textContent = formatStat(el, target) + suffix;
        return;
      }
      const duration = 1600;
      const startTime = performance.now();
      const step = now => {
        const progress = Math.min((now - startTime) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3); // easeOutCubic
        el.textContent = formatStat(el, target * eased) + suffix;
        if (progress < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };

    if ('IntersectionObserver' in window) {
      const statObserver = new IntersectionObserver(
        (entries, obs) => {
          entries.forEach(entry => {
            if (entry.isIntersecting) {
              runCount(entry.target);
              obs.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.4 }
      );
      statValues.forEach(el => statObserver.observe(el));
    } else {
      statValues.forEach(el => {
        const target = parseInt(el.getAttribute('data-target'), 10) || 0;
        el.textContent =
          formatStat(el, target) + (el.getAttribute('data-suffix') || '');
      });
    }
  }

  // Photo carousel — one photo at a time, click through with arrows or dots.
  const carousel = document.getElementById('photo-carousel');
  if (carousel) {
    const dotsWrap = carousel.querySelector('.carousel-dots');
    const prevBtn = carousel.querySelector('.carousel-prev');
    const nextBtn = carousel.querySelector('.carousel-next');

    // Keep the first slide (tefillin) first; shuffle the rest on each load.
    const rest = Array.from(carousel.querySelectorAll('.carousel-slide')).slice(1);
    for (let i = rest.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [rest[i], rest[j]] = [rest[j], rest[i]];
    }
    rest.forEach(slide => prevBtn.parentNode.insertBefore(slide, prevBtn));

    const slides = Array.from(carousel.querySelectorAll('.carousel-slide'));
    let index = 0;

    slides.forEach((_, i) => {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'carousel-dot' + (i === 0 ? ' active' : '');
      dot.setAttribute('aria-label', 'Show photo ' + (i + 1) + ' of ' + slides.length);
      dot.addEventListener('click', () => show(i));
      dotsWrap.appendChild(dot);
    });
    const dots = Array.from(dotsWrap.children);

    function show(i) {
      index = (i + slides.length) % slides.length;
      slides.forEach((s, n) => s.classList.toggle('active', n === index));
      dots.forEach((d, n) => d.classList.toggle('active', n === index));
    }

    if (prevBtn) prevBtn.addEventListener('click', () => show(index - 1));
    if (nextBtn) nextBtn.addEventListener('click', () => show(index + 1));
    carousel.addEventListener('keydown', e => {
      if (e.key === 'ArrowLeft') show(index - 1);
      else if (e.key === 'ArrowRight') show(index + 1);
    });
  }

  // Map Initialization: Choropleth (States light up)
  const mapElement = document.getElementById('map');
  if (mapElement && typeof L !== 'undefined') {
    // 1. Initialize Map
    // Center zoomed out to show most of US
    const map = L.map('map', {
      scrollWheelZoom: false,
      zoomControl: false // We recall re-add it or just leave it off for cleaner look
    });
    // Default view frames the US and Canada so Sam's engagements are the
    // focus; the rest of the world backdrop is still there when you zoom out.
    map.fitBounds([[24, -127], [62, -56]]);

    // Re-add zoom control in a better position if desire, or leave distinct. 
    // Let's add it bottom-right for "clean"
    L.control.zoom({
      position: 'bottomright'
    }).addTo(map);

    // 2. No external base tiles — the colored regions render directly on a
    //    solid dark background (set in CSS on .leaflet-container). This keeps
    //    the map self-contained and free of any third-party tile provider or
    //    API key.

    // 3. Data: speaking engagements per region (US states + Canadian provinces).
    // Tallied from Sam's speaking-engagements record. Canada's provinces are
    // colored individually; Mexico is colored as a whole country below.
    const regionData = {
      // United States
      "New York": 11,
      "California": 10,
      "Texas": 9,
      "Pennsylvania": 5,
      "Georgia": 3,
      "New Jersey": 11,
      "Colorado": 2,
      "Arizona": 2,
      "Florida": 2,
      "Maryland": 6,
      "Louisiana": 1,
      "Connecticut": 1,
      "North Carolina": 1,
      "Nevada": 2,
      "Kansas": 1,
      "Wisconsin": 1,
      "Ohio": 3,
      "Oklahoma": 1,
      "District of Columbia": 1,
      // Canada (provinces)
      "Ontario": 2,           // Toronto + Kingston
      "Quebec": 1,            // Montreal
      "British Columbia": 1   // Vancouver
    };

    // Mexico is colored as one whole country (the Mexico City engagement).
    const MEXICO_COUNT = 1;

    // 4. Color Scale Function
    function getColor(d) {
      return d >= 10 ? '#b91c1c' : // Brand Red (10+ engagements)
        d >= 6 ? '#ea580c' : // Dark Orange (6-9)
          d >= 3 ? '#fb923c' : // Brand Orange (3-5)
            d >= 2 ? '#fdba74' : // Light Orange (2)
              d >= 1 ? '#fed7aa' : // Very Light Orange (1)
                'transparent'; // No events
    }

    // 5. Style for a given engagement count
    function styleForCount(count) {
      return {
        fillColor: count > 0 ? getColor(count) : '#1e293b', // Muted land for inactive regions
        weight: 1,
        opacity: 1,
        color: 'rgba(148, 163, 184, 0.3)', // Border color
        dashArray: '',
        fillOpacity: count > 0 ? 0.8 : 0.55 // Active regions pop; land stays muted
      };
    }

    // 6. Add a colored region layer from a GeoJSON URL.
    //    getCount(feature) -> number of engagements for that shape
    //    getLabel(feature) -> name shown in the hover tooltip
    function addChoroplethLayer(url, getCount, getLabel) {
      return fetch(url)
        .then(response => response.json())
        .then(data => {
          L.geoJson(data, {
            style: feature => styleForCount(getCount(feature)),
            onEachFeature: (feature, layer) => {
              const count = getCount(feature);
              const name = getLabel(feature);
              layer.on({
                mouseover: e => {
                  e.target.setStyle({ weight: 2, color: '#fb923c', dashArray: '', fillOpacity: 0.9 });
                  e.target.bringToFront();
                  const content = count > 0
                    ? `<b>${name}</b><br/>${count} speaking engagement${count === 1 ? '' : 's'}`
                    : `${name}`;
                  e.target.bindTooltip(content, {
                    className: 'map-tooltip',
                    direction: 'top',
                    sticky: true,
                    opacity: 1
                  }).openTooltip();
                },
                mouseout: e => {
                  e.target.setStyle(styleForCount(count));
                  e.target.closeTooltip();
                },
                click: e => map.fitBounds(e.target.getBounds())
              });
            }
          }).addTo(map);
        })
        .catch(err => console.error('Could not load map layer:', url, err));
    }

    // 7. World backdrop — faint land shapes for every other country, so the
    //    map reads as a real world map with Sam's regions lit up inside it.
    //    (USA/Canada/Mexico are excluded here; their detailed, colored shapes
    //    are drawn by the layers below.)
    fetch('https://raw.githubusercontent.com/johan/world.geo.json/master/countries.geo.json')
      .then(r => r.json())
      .then(world => {
        L.geoJson(world, {
          interactive: false,
          filter: f => !['USA', 'CAN', 'MEX'].includes(f.id),
          style: () => ({
            fillColor: '#1e293b',
            fillOpacity: 0.55,
            weight: 0.8,
            opacity: 1,
            color: 'rgba(148, 163, 184, 0.22)'
          })
        }).addTo(map);
      })
      .catch(err => console.error('Could not load world backdrop:', err));

    // 8. Load the three colored region layers (US states, Canadian provinces, Mexico).
    const byName = feature => regionData[feature.properties.name] || 0;
    const nameOf = feature => feature.properties.name;

    // United States — state shapes
    addChoroplethLayer(
      'https://raw.githubusercontent.com/PublicaMundi/MappingAPI/master/data/geojson/us-states.json',
      byName,
      nameOf
    );
    // Canada — province shapes
    addChoroplethLayer(
      'https://raw.githubusercontent.com/codeforgermany/click_that_hood/main/public/data/canada.geojson',
      byName,
      nameOf
    );
    // Mexico — colored as one whole country
    addChoroplethLayer(
      'https://raw.githubusercontent.com/codeforgermany/click_that_hood/main/public/data/mexico.geojson',
      () => MEXICO_COUNT,
      () => 'Mexico'
    );
  }
});

// Cinematic reel — plays when scrolled into view, pauses when out, custom
// unmute, and collapses the header to just the "Book to Speak" button.
(function () {
  const section = document.getElementById('reel');
  const iframe = document.getElementById('reel-player');
  if (!section || !iframe) return;

  let player = null;
  let ready = false;

  function initPlayer() {
    player = new YT.Player('reel-player', {
      events: {
        onReady: function () {
          ready = true;
          setupUnmute();
        }
      }
    });
  }

  // Hook (or chain) the global the YouTube IFrame API calls when it loads.
  const prevReady = window.onYouTubeIframeAPIReady;
  window.onYouTubeIframeAPIReady = function () {
    if (typeof prevReady === 'function') prevReady();
    initPlayer();
  };

  if (window.YT && window.YT.Player) {
    initPlayer();
  } else if (!document.getElementById('yt-iframe-api')) {
    const tag = document.createElement('script');
    tag.id = 'yt-iframe-api';
    tag.src = 'https://www.youtube.com/iframe_api';
    document.head.appendChild(tag);
  }

  // One observer drives both the header collapse (always) and video
  // play/pause (once the player is ready).
  if ('IntersectionObserver' in window) {
    const obs = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          document.body.classList.toggle('reel-active', entry.isIntersecting);
          if (ready && player && typeof player.playVideo === 'function') {
            if (entry.isIntersecting) {
              player.playVideo();
            } else {
              player.pauseVideo();
            }
          }
        });
      },
      { threshold: 0.5 }
    );
    obs.observe(section);
  }

  function setupUnmute() {
    const btn = document.getElementById('reel-unmute');
    if (!btn) return;
    btn.addEventListener('click', function () {
      if (!player || typeof player.unMute !== 'function') return;
      player.unMute();
      player.setVolume(100);
      player.playVideo();
      btn.classList.add('is-hidden');
    });
  }
})();

// ===========================================================================
// Lead-capture modal.
//
// WHERE LEADS GO
//   Set LEAD_ENDPOINT below to a Google Apps Script web-app URL and every
//   submission appends a row to your Google Sheet — free, private, no third
//   party. Setup steps are in SETUP-lead-form.md next to this file.
//   Until you paste a URL in, the form still works: it falls back to opening
//   a pre-filled email to bookings@samsalz.org, so you never miss a lead.
//
// WHEN IT OPENS (deliberately NOT the instant someone arrives)
//   - ~25 seconds on the page, OR
//   - scrolled past ~50% of the page, OR
//   - exit-intent (mouse leaves toward the top of the window), whichever first.
//   - instantly when any "Book to Speak" button (data-open-booking) is clicked.
//   Shows at most once; if dismissed it stays away for 30 days (per browser).
// ===========================================================================
(function () {
  const LEAD_ENDPOINT = 'https://script.google.com/macros/s/AKfycbwRCNZIMia09Qmdc8z0y84G4zNXRmY3aCObCtYDwVAzxTZBMTbiIMNEUGek502AGw49/exec';
  const FALLBACK_EMAIL = 'bookings@samsalz.org';
  const SNOOZE_DAYS = 30;
  const STORAGE_KEY = 'samSalzLeadModal';

  const modal = document.getElementById('lead-modal');
  const form = document.getElementById('lead-form');
  if (!modal || !form) return;

  const card = modal.querySelector('.lead-modal-card');
  const roleSelect = document.getElementById('lead-role');
  const bookingFields = document.getElementById('lead-booking-fields');
  const viewForm = document.getElementById('lead-view-form');
  const viewSuccess = document.getElementById('lead-view-success');
  const viewFan = document.getElementById('lead-view-fan');
  const submitBtn = form.querySelector('.btn-lead-submit');

  let lastFocused = null;
  let autoTriggersArmed = true;

  // --- suppression (don't nag) ------------------------------------------
  function snoozed() {
    try {
      const until = Number(localStorage.getItem(STORAGE_KEY));
      return until && Date.now() < until;
    } catch (e) {
      return false;
    }
  }
  function snooze() {
    try {
      localStorage.setItem(STORAGE_KEY, String(Date.now() + SNOOZE_DAYS * 864e5));
    } catch (e) {}
  }

  // --- open / close ------------------------------------------------------
  function openModal() {
    if (!modal.hidden) return;
    autoTriggersArmed = false; // stop any pending auto-triggers once shown
    lastFocused = document.activeElement;
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
    const first = roleSelect || form.querySelector('input, select, textarea');
    if (first) setTimeout(() => first.focus(), 60);
  }
  function closeModal() {
    if (modal.hidden) return;
    modal.hidden = true;
    document.body.style.overflow = '';
    snooze();
    if (lastFocused && typeof lastFocused.focus === 'function') lastFocused.focus();
  }

  modal.querySelectorAll('[data-lead-close]').forEach(el =>
    el.addEventListener('click', closeModal)
  );
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !modal.hidden) closeModal();
  });
  // Simple focus trap inside the card
  modal.addEventListener('keydown', e => {
    if (e.key !== 'Tab' || modal.hidden) return;
    const f = card.querySelectorAll(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled])'
    );
    const visible = Array.prototype.filter.call(f, el => el.offsetParent !== null);
    if (!visible.length) return;
    const first = visible[0];
    const last = visible[visible.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  });

  // Any "Book to Speak" button opens the modal immediately (keeps its href as
  // a no-JS fallback).
  document.querySelectorAll('[data-open-booking]').forEach(el =>
    el.addEventListener('click', e => {
      e.preventDefault();
      openModal();
    })
  );

  // --- role branching ----------------------------------------------------
  function syncRole() {
    const isFan = roleSelect.value === 'Fan';
    const isBooking =
      roleSelect.value === 'Booking a speaker' ||
      roleSelect.value === 'Partnership / brand' ||
      roleSelect.value === 'Press / media';
    bookingFields.hidden = !isBooking;
    // A fan gets the friendly social CTA the moment they pick "I'm a fan".
    if (isFan) {
      viewForm.hidden = true;
      viewFan.hidden = false;
    }
  }
  roleSelect.addEventListener('change', syncRole);

  // --- validation --------------------------------------------------------
  function validEmail(v) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
  }
  function showError(msg) {
    let box = form.querySelector('.lead-error');
    if (!box) {
      box = document.createElement('p');
      box.className = 'lead-error';
      box.setAttribute('role', 'alert');
      form.insertBefore(box, form.firstChild);
    }
    box.textContent = msg;
  }
  function clearError() {
    const box = form.querySelector('.lead-error');
    if (box) box.remove();
  }

  // --- submit ------------------------------------------------------------
  function buildMailto(data) {
    const lines = [
      'Role: ' + (data.role || ''),
      'Name: ' + (data.name || ''),
      'Email: ' + (data.email || ''),
      'Organization: ' + (data.organization || ''),
      'Timeframe: ' + (data.timeframe || ''),
      'Audience size: ' + (data.audience_size || ''),
      'Budget: ' + (data.budget || ''),
      '',
      data.message || ''
    ];
    return (
      'mailto:' +
      FALLBACK_EMAIL +
      '?subject=' +
      encodeURIComponent('Speaking inquiry — ' + (data.name || 'website')) +
      '&body=' +
      encodeURIComponent(lines.join('\r\n'))
    );
  }

  form.addEventListener('submit', e => {
    e.preventDefault();
    clearError();

    // Honeypot: a real person never fills this.
    if (form.company_website && form.company_website.value) {
      return;
    }

    const data = {};
    new FormData(form).forEach((v, k) => (data[k] = String(v).trim()));

    // Required: role, name, valid email, consent.
    const missing = [];
    [['role', roleSelect], ['name', form.name], ['email', form.email]].forEach(([key, el]) => {
      const bad = !data[key] || (key === 'email' && !validEmail(data.email));
      el.classList.toggle('lead-invalid', bad);
      if (bad) missing.push(key);
    });
    if (missing.length) {
      showError(
        missing.indexOf('email') > -1 && data.email
          ? 'That email doesn’t look right — mind double-checking?'
          : 'Please add your name and a valid email.'
      );
      return;
    }
    if (!form.consent.checked) {
      showError('Please tick the box so Sam can reply to you.');
      return;
    }

    data.page = location.href;
    data.submitted_at = new Date().toISOString();

    // No endpoint configured yet → open a pre-filled email instead.
    if (!LEAD_ENDPOINT) {
      window.location.href = buildMailto(data);
      snooze();
      showSuccess(data.role, true);
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = 'Sending…';

    const body = new FormData();
    Object.keys(data).forEach(k => body.append(k, data[k]));

    // Apps Script web apps don't send CORS headers; no-cors posts the row and
    // returns an opaque response (which is fine — we just need it delivered).
    fetch(LEAD_ENDPOINT, { method: 'POST', mode: 'no-cors', body: body })
      .then(() => {
        snooze();
        showSuccess(data.role, false);
      })
      .catch(() => {
        // Network failed — fall back to email so the lead is never lost.
        window.location.href = buildMailto(data);
        snooze();
        showSuccess(data.role, true);
      });
  });

  function showSuccess(role, viaEmail) {
    viewForm.hidden = true;
    viewFan.hidden = true;
    viewSuccess.hidden = false;
    const msg = document.getElementById('lead-success-msg');
    if (msg) {
      msg.textContent = viaEmail
        ? 'Your email app should have opened with the details filled in — just hit send and Sam will take it from there.'
        : 'Sam will be in touch personally. Keep an eye on your inbox.';
    }
  }

  // --- auto-triggers (dwell / scroll / exit-intent) ----------------------
  function maybeAutoOpen() {
    if (!autoTriggersArmed || snoozed() || !modal.hidden) return;
    openModal();
  }

  if (!snoozed()) {
    // Dwell
    setTimeout(maybeAutoOpen, 25000);

    // Scroll depth (>50%)
    let scrollArmed = true;
    window.addEventListener(
      'scroll',
      () => {
        if (!scrollArmed) return;
        const scrolled = window.scrollY + window.innerHeight;
        const half = document.documentElement.scrollHeight * 0.5;
        if (scrolled >= half) {
          scrollArmed = false;
          maybeAutoOpen();
        }
      },
      { passive: true }
    );

    // Exit-intent (desktop): cursor leaves toward the top of the window.
    document.addEventListener('mouseout', e => {
      if (!e.relatedTarget && e.clientY <= 0) maybeAutoOpen();
    });
  }
})();
