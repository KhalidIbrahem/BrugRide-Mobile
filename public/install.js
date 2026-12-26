(function () {
  var ua = navigator.userAgent;
  var isIOS = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var isAndroid = /Android/.test(ua);
  var isInstalled = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

  function el(id) { return document.getElementById(id); }
  function show(id) { el(id).hidden = false; }
  function hide(id) { el(id).hidden = true; }

  function installed() {
    ['desktop', 'ios', 'android'].forEach(hide);
    show('installed');
  }

  if (isInstalled) return installed();
  if (isIOS) { hide('desktop'); show('ios'); }
  if (isAndroid) { hide('desktop'); show('android'); }

  // Chrome on Android offers a one-tap install when the page is served over https
  var promptEvent = null;
  window.addEventListener('beforeinstallprompt', function (event) {
    if (!isAndroid) return;
    event.preventDefault();
    promptEvent = event;
    show('install');
    hide('android-steps');
  });
  el('install').addEventListener('click', function () {
    if (!promptEvent) return;
    promptEvent.prompt();
    promptEvent = null;
    hide('install');
    show('android-steps');
  });
  window.addEventListener('appinstalled', installed);
})();
