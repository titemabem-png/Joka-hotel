 /* ==========================================================
   Joka Hotel: script.js
   1. Header turns solid when you scroll
   2. Mobile menu (hamburger), created here so the HTML stays as is
   3. Highlights the current section in the menu
   4. Cards fade in on scroll (only in browsers without CSS scroll animations)
   5. Gallery lightbox (tap a photo to enlarge, swipe or arrows to browse)
   6. Booking form checks, then opens WhatsApp or the email app
========================================================== */
(function () {
    'use strict';

    /* ---------- SETTINGS: change these ---------- */
    var CONFIG = {
        email: 'yjokahotel@gmail.com',
        // Hotel WhatsApp number in international format, digits only (example: '2519XXXXXXXX').
        // Leave '' to send booking requests by email instead.
        whatsapp: '',
        // Send bookings straight to the hotel inbox with a free form service (see instructions).
        // Examples:  'https://formsubmit.co/ajax/yjokahotel@gmail.com'
        //            'https://api.web3forms.com/submit'  (also fill accessKey below)
        // Leave '' to use WhatsApp or the visitor's email app instead.
        formEndpoint: '',
        accessKey: ''   // only for Web3Forms
    };

    var MSG = {
        name: 'Please enter your full name.',
        email: 'Please enter a valid email address.',
        checkin: 'Please choose a check-in date (today or later).',
        checkout: 'Check-out must be after check-in.',
        guests: 'Please enter the number of guests (1 or more).',
        sending: 'Sending your request...',
        sent: 'Thank you! Your booking request has been sent. The hotel will contact you soon.',
        sendFail: 'Sorry, we could not send your request. Please try again or contact the hotel directly.',
        okEmail: 'Your email app will open with your booking request. Please press Send to complete it.',
        okWhatsApp: 'WhatsApp will open with your booking request. Please press Send to complete it.'
    };

    var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
    var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };

    var header = $('header');
    var navbar = $('.navbar');
    var links = $('.nav-links');

    /* ---------- 1. Header state ---------- */
    function onScroll() {
        header.classList.toggle('scrolled', window.scrollY > 40);
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    /* ---------- 2. Mobile menu ---------- */
    var toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'menu-toggle';
    toggle.setAttribute('aria-label', 'Open menu');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-controls', 'nav-links');
    toggle.innerHTML = '<span></span><span></span><span></span>';
    links.id = 'nav-links';
    navbar.appendChild(toggle);

    function setMenu(open) {
        header.classList.toggle('nav-open', open);
        toggle.setAttribute('aria-expanded', String(open));
        toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    }

    toggle.addEventListener('click', function () {
        setMenu(!header.classList.contains('nav-open'));
    });
    $$('a', links).forEach(function (a) {
        a.addEventListener('click', function () { setMenu(false); });
    });
    window.addEventListener('resize', function () {
        if (window.innerWidth > 768) setMenu(false);
    });

    /* ---------- 3. Highlight current section ---------- */
    // sections without their own menu link highlight the link they belong to
    var GROUP = { suites: 'rooms', highlights: 'services', booking: 'contact', feedback: 'contact' };
    var linkMap = {};
    $$('a', links).forEach(function (a) {
        linkMap[a.getAttribute('href').slice(1)] = a;
    });
      if ('IntersectionObserver' in window) {
        var spy = new IntersectionObserver(function (entries) {
            entries.forEach(function (en) {
                if (!en.isIntersecting) return;
                Object.keys(linkMap).forEach(function (k) { linkMap[k].classList.remove('active'); });
                var key = GROUP[en.target.id] || en.target.id;
                if (linkMap[key]) linkMap[key].classList.add('active');
            });
        }, { rootMargin: '-45% 0px -50% 0px' });
        $$('main section[id]').forEach(function (s) { spy.observe(s); });
    }

    /* ---------- 4. Reveal on scroll (fallback) ---------- */
    var cssScrollAnim = window.CSS && CSS.supports && CSS.supports('animation-timeline: view()');
    var reduceMotion = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

    if ('IntersectionObserver' in window && !cssScrollAnim && !reduceMotion) {
        var io = new IntersectionObserver(function (entries, ob) {
            entries.forEach(function (e) {
                if (!e.isIntersecting) return;
                e.target.classList.add('in');
                ob.unobserve(e.target);
                // remove the helper classes afterwards so hover effects work again
                setTimeout(function () { e.target.classList.remove('reveal', 'in'); }, 900);
            });
        }, { threshold: 0.15 });

        $$('.room-card, .jx-card, .service, .jx-feat article, .jx-stats li').forEach(function (el) {
            el.classList.add('reveal');
            io.observe(el);
        });
    }

    /* ---------- 5. Gallery lightbox ---------- */
    var imgs = $$('.gallery-container img');
    if (imgs.length) {
        var lb = document.createElement('div');
        lb.className = 'lb';
        lb.setAttribute('role', 'dialog');
        lb.setAttribute('aria-modal', 'true');
        lb.setAttribute('aria-label', 'Photo viewer');
        lb.innerHTML =
            '<button type="button" class="lb-close" aria-label="Close">&times;</button>' +
            '<button type="button" class="lb-prev" aria-label="Previous photo">&#10094;</button>' +
            '<img alt="">' +
            '<button type="button" class="lb-next" aria-label="Next photo">&#10095;</button>' +
            '<div class="lb-cap"></div>';
        document.body.appendChild(lb);

        var big = $('img', lb);
        var cap = $('.lb-cap', lb);
        var cur = 0;

        var show = function (i) {
            cur = (i + imgs.length) % imgs.length;
            big.src = imgs[cur].currentSrc || imgs[cur].src;
            big.alt = imgs[cur].alt;
            cap.textContent = imgs[cur].alt + ' (' + (cur + 1) + '/' + imgs.length + ')';
        };
        var openLb = function (i) {
            show(i);
            lb.classList.add('open');
            document.body.style.overflow = 'hidden';
            $('.lb-close', lb).focus();
        };
        var closeLb = function () {
            lb.classList.remove('open');
            document.body.style.overflow = '';
        };

        imgs.forEach(function (im, i) {
            im.tabIndex = 0;
            im.setAttribute('role', 'button');
            im.addEventListener('click', function () { openLb(i); });
            im.addEventListener('keydown', function (e) {
                if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openLb(i); }
            });
        });

        lb.addEventListener('click', function (e) {
            var c = e.target.classList;
            if (e.target === lb || c.contains('lb-close')) closeLb();
            else if (c.contains('lb-prev')) show(cur - 1);
            else if (c.contains('lb-next')) show(cur + 1);
        });

        document.addEventListener('keydown', function (e) {
            if (!lb.classList.contains('open')) return;
            if (e.key === 'Escape') closeLb();
            if (e.key === 'ArrowLeft') show(cur - 1);
            if (e.key === 'ArrowRight') show(cur + 1);
        });
 var startX = null;
        lb.addEventListener('touchstart', function (e) { startX = e.touches[0].clientX; }, { passive: true });
        lb.addEventListener('touchend', function (e) {
            if (startX === null) return;
            var dx = e.changedTouches[0].clientX - startX;
            if (Math.abs(dx) > 50) show(dx < 0 ? cur + 1 : cur - 1);
            startX = null;
        });
    }

    /* ---------- 6. Booking form ---------- */
    var form = $('.booking form');
    if (form) {
        var f = {
            name: $('#name'), email: $('#email'), checkin: $('#checkin'),
            checkout: $('#checkout'), guests: $('#guests')
        };

        var pad = function (n) { return String(n).padStart(2, '0'); };
        var iso = function (d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
        var parse = function (v) { return new Date(v + 'T00:00:00'); };

        var today = iso(new Date());
        f.checkin.min = today;
        f.checkout.min = today;

        f.checkin.addEventListener('change', function () {
            if (!f.checkin.value) return;
            var next = parse(f.checkin.value);
            next.setDate(next.getDate() + 1);
            f.checkout.min = iso(next);
            if (f.checkout.value && f.checkout.value < f.checkout.min) f.checkout.value = '';
        });

        var msg = document.createElement('p');
        msg.className = 'form-msg';
        msg.setAttribute('role', 'alert');
        form.insertBefore(msg, $('button[type="submit"]', form));

        var clearState = function () {
            msg.className = 'form-msg';
            msg.textContent = '';
            Object.keys(f).forEach(function (k) { f[k].classList.remove('invalid'); });
        };
        var fail = function (el, text) {
            el.classList.add('invalid');
            msg.className = 'form-msg error';
            msg.textContent = text;
            el.focus();
        };

        Object.keys(f).forEach(function (k) {
            f[k].addEventListener('input', function () { f[k].classList.remove('invalid'); });
        });

        form.addEventListener('submit', function (e) {
            e.preventDefault();
            clearState();

            var name = f.name.value.trim();
            var email = f.email.value.trim();
            var guests = parseInt(f.guests.value, 10);

            if (name.length < 2) return fail(f.name, MSG.name);
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail(f.email, MSG.email);
            if (!f.checkin.value || f.checkin.value < today) return fail(f.checkin, MSG.checkin);
            if (!f.checkout.value || f.checkout.value <= f.checkin.value) return fail(f.checkout, MSG.checkout);
            if (!guests || guests < 1) return fail(f.guests, MSG.guests);

            var nights = Math.round((parse(f.checkout.value) - parse(f.checkin.value)) / 86400000);
            var text =
                'Booking request, Joka Hotel\n' +
                'Name: ' + name + '\n' +
                'Email: ' + email + '\n' +
                'Check-in: ' + f.checkin.value + '\n' +
                'Check-out: ' + f.checkout.value + ' (' + nights + ' night' + (nights > 1 ? 's' : '') + ')\n' +
                'Guests: ' + guests;

            if (CONFIG.formEndpoint) {
                var btn = $('button[type="submit"]', form);
                var payload = {
                    subject: 'Booking request: ' + name,
                    _subject: 'Booking request: ' + name,
                    name: name,
                    email: email,
                    checkin: f.checkin.value,
                    checkout: f.checkout.value,
                    nights: nights,
                    guests: guests,
                    message: text
                };
                if (CONFIG.accessKey) payload.access_key = CONFIG.accessKey;

                btn.disabled = true;
                msg.className = 'form-msg ok';
                msg.textContent = MSG.sending;
 fetch(CONFIG.formEndpoint, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
                    body: JSON.stringify(payload)
                }).then(function (res) {
                    if (!res.ok) throw new Error('HTTP ' + res.status);
                    form.reset();
                    msg.className = 'form-msg ok';
                    msg.textContent = MSG.sent;
                }).catch(function () {
                    msg.className = 'form-msg error';
                    msg.textContent = MSG.sendFail;
                }).then(function () {
                    btn.disabled = false;
                });
                return;
            }

            if (CONFIG.whatsapp) {
                window.open('https://wa.me/' + CONFIG.whatsapp + '?text=' + encodeURIComponent(text), '_blank', 'noopener');
                msg.className = 'form-msg ok';
                msg.textContent = MSG.okWhatsApp;
            } else {
                window.location.href = 'mailto:' + CONFIG.email +
                    '?subject=' + encodeURIComponent('Booking request: ' + name) +
                    '&body=' + encodeURIComponent(text);
                msg.className = 'form-msg ok';
                msg.textContent = MSG.okEmail;
            }
        });
    }
})();