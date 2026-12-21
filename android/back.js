// Loaded after app.js in the APK only. Tabs and search dialogs have no URL,
// so WebView.canGoBack() alone cannot tell whether Snowline is at the root.
(() => {
  const screens = [];

  function rememberScreen() {
    const query = $('#search-input');
    screens.push({
      route, tab, back, hash: location.hash || '#favorites', scroll: window.scrollY,
      directory: $('#directory-input')?.value,
      pass: filters.directory,
      search: query && {
        value: query.value, pass: filters.search, scroll: $('#search-list').scrollTop,
      },
    });
  }

  function goBack() {
    if (modal.open) {
      modal.close();
      return true;
    }
    if (route.page === 'favorites' && tab === 'snow') return false;

    const previous = screens.pop();
    if (!previous) {
      // A restored WebView can start on a detail URL with no in-memory stack.
      history.replaceState(null, '', '#favorites');
      tab = 'snow';
      navigate();
      return true;
    }

    history.replaceState(null, '', previous.hash);
    ({ route, tab, back } = previous);
    filters.directory = previous.pass;
    display();
    if (previous.directory != null) {
      $('#directory-input').value = previous.directory;
      updateList();
    }
    window.scrollTo(0, previous.scroll);
    if (previous.search) {
      search();
      $('#search-input').value = previous.search.value;
      $('#search-input').blur();
      modal.querySelector('[data-pass="' + previous.search.pass + '"]').click();
      $('#search-list').scrollTop = previous.search.scroll;
    }
    return true;
  }

  // Capture state before the app changes tabs or closes a search result list.
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#"]');
    const nextTab = event.target.closest('[data-action="tab"]')?.dataset.key;
    if (!link && !nextTab) return;
    if (link?.closest('.detail-top')) {
      event.preventDefault();
      goBack();
    } else if (link?.hash === '#favorites' || nextTab === 'snow') {
      screens.length = 0;
      if (link && tab !== 'snow') {
        tab = 'snow';
        if (route.page === 'favorites') display();
      }
    } else if (nextTab ? nextTab !== tab : link.hash !== location.hash) {
      rememberScreen();
    }
  }, true);

  window.snowlineBack = goBack;
})();
