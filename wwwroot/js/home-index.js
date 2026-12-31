// @ts-nocheck
    // Animated count-up for every stat value on load
    document.querySelectorAll('.card-number[data-count]').forEach(function (el) {
        var target = parseInt(el.getAttribute('data-count'), 10) || 0;
        var duration = 1100;
        var startTime = null;

        function step(timestamp) {
            if (!startTime) startTime = timestamp;
            var progress = Math.min((timestamp - startTime) / duration, 1);
            var eased = 1 - Math.pow(1 - progress, 3);
            el.textContent = Math.floor(eased * target).toLocaleString();
            if (progress < 1) {
                requestAnimationFrame(step);
            } else {
                el.textContent = target.toLocaleString();
            }
        }
        requestAnimationFrame(step);
    });

    // Animate progress bar fills on load
    window.addEventListener('load', function () {
        document.querySelectorAll('.stat-progress-fill').forEach(function (bar) {
            var target = bar.getAttribute('data-target') || 0;
            setTimeout(function () {
                bar.style.width = target + '%';
            }, 150);
        });
    });
