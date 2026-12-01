// Chrome API stand-in for rendering the popup in a regular local QA tab.
// Real injection is exercised separately by the form fixture, never by this shim.
window.chrome = {
  storage: { local: {
    async get() { return { token: 'fixture-only', ...JSON.parse(sessionStorage.getItem('fixture-state') ?? '{}') }; },
    async set(value) { sessionStorage.setItem('fixture-state', JSON.stringify({ ...JSON.parse(sessionStorage.getItem('fixture-state') ?? '{}'), ...value })); }
  } },
  tabs: { async query() { return [{ id: 1 }]; } },
  scripting: { async executeScript() { throw new Error('Local popup fixture: use /fixture.html to test form operations. Actual Chrome injection requires loading the extension.'); } }
};
