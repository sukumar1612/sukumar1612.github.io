// Interactive pieces: the signals chart in the hero, the pipeline stages,
// and picture slots that fall back to a label when an image is missing.
(function () {
  "use strict";

  // ---- Signals chart --------------------------------------------------------
  var metrics = {
    glucose: {
      label: "Glucose", unit: "mmol/L", min: 3, max: 11, decimals: 1,
      data: [5.4, 5.2, 5.1, 5.0, 5.1, 5.3, 5.6, 7.8, 8.9, 7.2, 6.1, 5.8, 7.4, 8.6, 7.9, 6.6, 5.9, 5.7, 6.8, 8.4, 9.1, 7.6, 6.4, 5.8]
    },
    hr: {
      label: "Heart rate", unit: "bpm", min: 40, max: 120, decimals: 0,
      data: [56, 54, 53, 52, 53, 58, 66, 78, 74, 70, 72, 75, 84, 79, 73, 70, 88, 112, 96, 76, 70, 64, 60, 58]
    },
    steps: {
      label: "Steps", unit: "steps/h", min: 0, max: 3000, decimals: 0,
      data: [0, 0, 0, 0, 0, 0, 120, 900, 1400, 300, 250, 400, 1100, 350, 300, 280, 500, 2600, 1800, 400, 200, 100, 0, 0]
    }
  };

  var chart = document.querySelector("[data-signals]");
  if (chart) {
    // Position is held in minutes from midnight, snapped to STEP, so the
    // dot slides along the curve instead of jumping hour to hour.
    var STEP = 5;
    var LAST = 23 * 60;
    var state = { metric: "glucose", at: 20 * 60 };
    var tabs = chart.querySelectorAll(".tab");
    var scrub = chart.querySelector(".scrub");
    var area = chart.querySelector(".area");
    var trace = chart.querySelector(".trace");
    var cursor = chart.querySelector(".cursor");
    var dot = chart.querySelector(".dot");
    var yMax = chart.querySelector("[data-ymax]");
    var yMin = chart.querySelector("[data-ymin]");
    var value = chart.querySelector("[data-value]");
    var unit = chart.querySelector("[data-unit]");
    var time = chart.querySelector("[data-time]");

    var two = function (n) { return (n < 10 ? "0" : "") + n; };
    var clock = function (mins) { return two(Math.floor(mins / 60)) + ":" + two(mins % 60); };

    var points = function (m) {
      var n = m.data.length;
      return m.data.map(function (v, i) {
        return {
          x: 10 + i * (580 / (n - 1)),
          y: 150 - ((v - m.min) / (m.max - m.min)) * 130,
          v: v
        };
      });
    };

    var pathFor = function (pts) {
      var d = "";
      pts.forEach(function (p, i) {
        if (i === 0) { d = "M" + p.x.toFixed(1) + " " + p.y.toFixed(1); return; }
        var q = pts[i - 1];
        var dx = (p.x - q.x) / 3;
        d += " C" + (q.x + dx).toFixed(1) + " " + q.y.toFixed(1) + ", " +
          (p.x - dx).toFixed(1) + " " + p.y.toFixed(1) + ", " +
          p.x.toFixed(1) + " " + p.y.toFixed(1);
      });
      return d;
    };

    // The curve's control points sit at thirds of each hour, so x is linear in
    // the Bezier parameter and y (and the value) follow the same cubic weights.
    var sample = function (pts, mins) {
      var h = Math.min(Math.floor(mins / 60), pts.length - 2);
      var u = mins / 60 - h;
      var q = pts[h], p = pts[h + 1];
      var w0 = (1 - u) * (1 - u) * (1 - u) + 3 * (1 - u) * (1 - u) * u;
      var w1 = 3 * (1 - u) * u * u + u * u * u;
      return { x: q.x + u * (p.x - q.x), y: q.y * w0 + p.y * w1, v: q.v * w0 + p.v * w1 };
    };

    var render = function () {
      var m = metrics[state.metric];
      var pts = points(m);
      var d = pathFor(pts);
      trace.setAttribute("d", d);
      area.setAttribute("d", d + " L" + pts[pts.length - 1].x.toFixed(1) + " 150 L" + pts[0].x.toFixed(1) + " 150 Z");
      yMax.textContent = m.max;
      yMin.textContent = m.min;
      var s = sample(pts, state.at);
      cursor.setAttribute("x1", s.x.toFixed(1));
      cursor.setAttribute("x2", s.x.toFixed(1));
      dot.setAttribute("cx", s.x.toFixed(1));
      dot.setAttribute("cy", s.y.toFixed(1));
      value.textContent = m.decimals ? s.v.toFixed(m.decimals) : String(Math.round(s.v));
      unit.textContent = m.unit;
      time.textContent = clock(state.at);
      scrub.setAttribute("aria-valuenow", state.at);
      scrub.setAttribute("aria-valuetext", clock(state.at));
      tabs.forEach(function (t) {
        t.setAttribute("aria-selected", t.dataset.metric === state.metric ? "true" : "false");
      });
    };

    // Haptics. Android browsers expose navigator.vibrate. iOS browsers (all
    // WebKit: Safari, Chrome, Brave) do not, but iOS 17.4+ plays the system
    // tick whenever a native <input type="checkbox" switch> toggles, so we keep
    // one off-screen and flip it from inside the user's gesture.
    var canVibrate = typeof navigator.vibrate === "function";
    var tick = null;
    (function () {
      var input = document.createElement("input");
      input.type = "checkbox";
      input.setAttribute("switch", "");
      if (!("switch" in input)) { return; }
      var label = document.createElement("label");
      label.setAttribute("aria-hidden", "true");
      label.style.cssText = "position:fixed;left:-9999px;top:0;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none";
      input.tabIndex = -1;
      label.appendChild(input);
      document.body.appendChild(label);
      tick = function () { label.click(); };
    })();
    var lastBuzz = 0;
    var buzz = function () {
      var now = Date.now();
      if (now - lastBuzz < 40) { return; }
      lastBuzz = now;
      try {
        if (canVibrate) { navigator.vibrate(4); }
        if (tick) { tick(); }
      } catch (e) { /* no haptics on this device */ }
    };

    var moveTo = function (mins, haptic) {
      mins = Math.round(mins / STEP) * STEP;
      mins = Math.max(0, Math.min(LAST, mins));
      if (mins === state.at) { return; }
      state.at = mins;
      render();
      if (haptic) { buzz(); }
    };

    var fromPointer = function (e) {
      var r = scrub.getBoundingClientRect();
      // The plot spans x = 10..590 of a 600-wide viewBox.
      var f = ((e.clientX - r.left) / r.width - 10 / 600) / (580 / 600);
      moveTo(f * LAST, e.pointerType === "touch" || e.pointerType === "pen");
    };

    scrub.addEventListener("pointermove", fromPointer);
    scrub.addEventListener("pointerdown", function (e) {
      fromPointer(e);
      try { scrub.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    });
    scrub.addEventListener("keydown", function (e) {
      var step = e.shiftKey ? 60 : 15;
      if (e.key === "ArrowRight" || e.key === "ArrowUp") { e.preventDefault(); moveTo(state.at + step, true); }
      else if (e.key === "ArrowLeft" || e.key === "ArrowDown") { e.preventDefault(); moveTo(state.at - step, true); }
      else if (e.key === "Home") { e.preventDefault(); moveTo(0, true); }
      else if (e.key === "End") { e.preventDefault(); moveTo(LAST, true); }
    });

    tabs.forEach(function (t) {
      t.addEventListener("click", function () { state.metric = t.dataset.metric; render(); });
    });

    render();
  }

  // ---- Pipeline stages ------------------------------------------------------
  var pipeline = document.querySelector("[data-pipeline]");
  if (pipeline) {
    var stages = pipeline.querySelectorAll(".stage");
    var title = pipeline.querySelector("[data-stage-title]");
    var body = pipeline.querySelector("[data-stage-body]");
    stages.forEach(function (s) {
      s.addEventListener("click", function () {
        stages.forEach(function (o) { o.setAttribute("aria-pressed", o === s ? "true" : "false"); });
        title.textContent = s.dataset.title;
        body.textContent = s.dataset.body;
      });
    });
  }

  // ---- Picture slots --------------------------------------------------------
  document.querySelectorAll(".pic img").forEach(function (img) {
    var slot = img.parentNode;
    var missing = function () { slot.classList.add("missing"); };
    if (img.complete && img.naturalWidth === 0) { missing(); }
    img.addEventListener("error", missing);
  });
})();
