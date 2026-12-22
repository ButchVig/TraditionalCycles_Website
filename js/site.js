/* Traditional Cycles - site scripts
   Blog posts come from content/blog.json, gallery photos from content/gallery.json.
   The owner's editor (added later) writes to those two files. */

(function () {
  "use strict";

  // Mobile menu
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("site-nav");
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
  }

  // Footer year
  var year = document.querySelector("[data-year]");
  if (year) year.textContent = new Date().getFullYear();

  // Helpers
  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function slugify(text) {
    return String(text || "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
  }

  function formatDate(value) {
    var d = new Date(value);
    if (isNaN(d)) return "";
    return d.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });
  }

  function paragraphs(text) {
    return String(text || "")
      .split(/\n\s*\n/)
      .map(function (p) { return p.trim(); })
      .filter(Boolean)
      .map(function (p) { return "<p>" + esc(p).replace(/\n/g, "<br>") + "</p>"; })
      .join("");
  }

  function loadJSON(path) {
    return fetch(path, { cache: "no-cache" }).then(function (res) {
      if (!res.ok) throw new Error("Could not load " + path);
      return res.json();
    });
  }

  // Image resizing: on the live site, photos are served through Netlify's Image CDN at the
  // width needed. On a local preview (no Netlify), the original file is used instead.
  var isLocal = location.protocol === "file:" || /^(localhost|127\.0\.0\.1|)$/.test(location.hostname);

  function imgSrc(path, width) {
    if (!path) return "";
    if (/^https?:\/\//.test(path)) return path;
    var p = path.charAt(0) === "/" ? path : "/" + path;
    if (isLocal) return p;
    return "/.netlify/images?url=" + encodeURIComponent(p) + "&w=" + width;
  }

  var loadError = '<p class="notice">This content couldn\'t load right now. Please try again later.</p>';

  // Blog
  function getPosts() {
    return loadJSON("content/blog.json").then(function (data) {
      var posts = (data && data.posts) || [];
      posts.forEach(function (p) { p.slug = slugify(p.title); });
      return posts.sort(function (a, b) { return new Date(b.date) - new Date(a.date); });
    });
  }

  function readTime(text) {
    var words = String(text || "").trim().split(/\s+/).filter(Boolean).length;
    return Math.max(1, Math.round(words / 200)) + " min read";
  }

  function postMeta(p) {
    return esc(formatDate(p.date)) + " &middot; " + esc(readTime(p.body));
  }

  function postCard(p) {
    var img = p.image
      ? '<img src="' + esc(imgSrc(p.image, 1000)) + '" alt="" loading="lazy">'
      : "";
    return (
      '<article class="card"><a href="post.html?p=' + encodeURIComponent(p.slug) + '">' +
      img +
      '<div class="card-body">' +
      '<p class="meta">' + postMeta(p) + "</p>" +
      "<h3>" + esc(p.title) + "</h3>" +
      "<p>" + esc(p.summary) + "</p>" +
      "</div></a></article>"
    );
  }

  document.querySelectorAll("[data-posts]").forEach(function (el) {
    var limit = parseInt(el.getAttribute("data-limit"), 10) || Infinity;
    getPosts()
      .then(function (posts) {
        el.innerHTML = posts.length
          ? posts.slice(0, limit).map(postCard).join("")
          : '<p class="notice">No posts yet. Check back soon.</p>';
      })
      .catch(function () { el.innerHTML = loadError; });
  });

  var postEl = document.querySelector("[data-post]");
  if (postEl) {
    var slug = new URLSearchParams(window.location.search).get("p");
    getPosts()
      .then(function (posts) {
        var post = posts.filter(function (p) { return p.slug === slug; })[0];
        if (!post) {
          postEl.innerHTML =
            '<div class="post-header"><h1>Post not found</h1>' +
            '<a class="text-link back-link" href="blog.html">Back to the blog</a></div>';
          return;
        }
        document.title = post.title + " | Traditional Cycles";
        postEl.innerHTML =
          '<header class="post-header">' +
          '<p class="meta">' + postMeta(post) + "</p>" +
          "<h1>" + esc(post.title) + "</h1></header>" +
          (post.image ? '<img class="post-image" src="' + esc(imgSrc(post.image, 2000)) + '" alt="">' : "") +
          '<div class="prose">' + paragraphs(post.body) + "</div>" +
          '<a class="text-link back-link" href="blog.html">Back to the blog</a>';
      })
      .catch(function () { postEl.innerHTML = loadError; });
  }

  // Gallery
  var lightbox = document.querySelector(".lightbox");
  var lbImg = lightbox && lightbox.querySelector("img");
  var lbCaption = lightbox && lightbox.querySelector(".lightbox-caption");
  var current = [];
  var index = 0;

  function show(i) {
    index = (i + current.length) % current.length;
    var photo = current[index];
    lbImg.src = imgSrc(photo.image, 2400);
    lbImg.alt = photo.caption || "";
    lbCaption.textContent = photo.caption || "";
  }

  if (lightbox) {
    lightbox.querySelector("[data-prev]").addEventListener("click", function () { show(index - 1); });
    lightbox.querySelector("[data-next]").addEventListener("click", function () { show(index + 1); });
    lightbox.querySelector("[data-close]").addEventListener("click", function () { lightbox.close(); });
    lightbox.addEventListener("click", function (e) { if (e.target === lightbox) lightbox.close(); });
    lightbox.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft") show(index - 1);
      if (e.key === "ArrowRight") show(index + 1);
    });
  }

  document.querySelectorAll("[data-gallery]").forEach(function (el) {
    var limit = parseInt(el.getAttribute("data-limit"), 10) || Infinity;
    loadJSON("content/gallery.json")
      .then(function (data) {
        var photos = ((data && data.photos) || [])
          .filter(function (p) { return p && p.image; })
          .slice(0, limit);
        var thumbWidth = el.classList.contains("carousel") ? 800 : 1200;
        if (!photos.length) {
          el.innerHTML = '<p class="notice">Photos coming soon.</p>';
          return;
        }
        el.innerHTML = photos
          .map(function (p, i) {
            return (
              '<button class="gallery-item" type="button" data-index="' + i + '">' +
              '<img src="' + esc(imgSrc(p.image, thumbWidth)) + '" alt="' + esc(p.caption) + '" loading="lazy">' +
              "</button>"
            );
          })
          .join("");

        // On the home page, photos link to the full gallery instead of opening the lightbox
        el.querySelectorAll(".gallery-item").forEach(function (btn) {
          btn.addEventListener("click", function () {
            if (!lightbox) {
              window.location.href = "gallery.html";
              return;
            }
            current = photos;
            show(parseInt(btn.getAttribute("data-index"), 10));
            lightbox.showModal();
          });
        });
      })
      .catch(function () { el.innerHTML = loadError; });
  });

  // Home page photo carousel arrows
  document.querySelectorAll(".carousel-wrap").forEach(function (wrap) {
    var track = wrap.querySelector(".carousel");
    var prev = wrap.querySelector(".carousel-arrow.prev");
    var next = wrap.querySelector(".carousel-arrow.next");
    function step() { return track.clientWidth * 0.8; }
    function update() {
      if (prev) prev.hidden = track.scrollLeft < 10;
      if (next) next.hidden = track.scrollLeft + track.clientWidth >= track.scrollWidth - 10;
    }
    if (prev) prev.addEventListener("click", function () { track.scrollBy({ left: -step(), behavior: "smooth" }); });
    if (next) next.addEventListener("click", function () { track.scrollBy({ left: step(), behavior: "smooth" }); });
    track.addEventListener("scroll", update);
    window.addEventListener("resize", update);
    new MutationObserver(update).observe(track, { childList: true });
    update();
  });
})();
