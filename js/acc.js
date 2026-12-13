(function () {
        var ACC = document.querySelectorAll('.acc');
        Array.prototype.forEach.call(ACC, function (box) {
          Array.prototype.forEach.call(box.querySelectorAll('.acc-h'), function (btn) {
            btn.addEventListener('click', function () {
              var panel = document.getElementById(btn.getAttribute('aria-controls'));
              if (!panel) return;
              var open = btn.getAttribute('aria-expanded') === 'true';
              if (open) {
                panel.style.height = panel.scrollHeight + 'px';
                requestAnimationFrame(function () { panel.style.height = '0px'; panel.style.opacity = '0'; });
                btn.setAttribute('aria-expanded', 'false');
              } else {
                panel.style.height = panel.scrollHeight + 'px';
                panel.style.opacity = '1';
                btn.setAttribute('aria-expanded', 'true');
                var done = function (ev) {
                  if (ev && ev.propertyName !== 'height') return;
                  panel.style.height = 'auto';
                  panel.removeEventListener('transitionend', done);
                };
                panel.addEventListener('transitionend', done);
              }
            });
          });
        });
      })();
