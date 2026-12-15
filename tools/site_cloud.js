/* rtm.onl only: Google sign-in and a private copy of each person's list in Firestore.
   The page asks window.rtmCloud for the signed-in user; without it the list stays in the browser. */
(function () {
  var cfg = window.RTM_FIREBASE;
  if (!cfg || !cfg.apiKey) return;
  var V = '10.14.1', base = 'https://www.gstatic.com/firebasejs/' + V + '/';
  function load(src) {
    return new Promise(function (ok, fail) {
      var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = fail; document.head.appendChild(s);
    });
  }
  var api = { user: null };
  var libs = load(base + 'firebase-app-compat.js')
    .then(function () {
      var more = [load(base + 'firebase-auth-compat.js'), load(base + 'firebase-firestore-compat.js')];
      if (cfg.appCheckKey) more.push(load(base + 'firebase-app-check-compat.js').catch(function () {}));
      return Promise.all(more);
    })
    .then(function () {
      firebase.initializeApp(cfg);
      if (cfg.appCheckKey && firebase.appCheck) {   // App Check: the database answers only requests that come from rtm.onl itself
        try { firebase.appCheck().activate(new firebase.appCheck.ReCaptchaEnterpriseProvider(cfg.appCheckKey), true); } catch (e) { /* the page keeps working; the database decides */ }
      }
      firebase.auth().getRedirectResult().catch(function () { /* a sign-in that came back by redirect and failed: the page stays signed out */ });
      return firebase;
    });
  api.ready = libs.then(function (fb) {
    return new Promise(function (ok) {
      var first = true;
      fb.auth().onAuthStateChanged(function (u) {
        var was = api.user ? api.user.uid : null;
        api.user = u ? { uid: u.uid, email: u.email || '' } : null;
        if (first) { first = false; ok(api.user); return; }
        if ((api.user ? api.user.uid : null) !== was) location.reload();   // signed in or out: start over with the right list
      });
    });
  }).catch(function () { return null; });
  api.doc = function (uid) {
    var ref = firebase.firestore().collection('users').doc(uid);
    return {
      onSnapshot: function (next, err) {
        return ref.onSnapshot({ includeMetadataChanges: true }, function (snap) {
          next({ exists: snap.exists, data: function () { return snap.data(); }, metadata: { fromCache: snap.metadata.fromCache } });
        }, err);
      },
      set: function (data) { return ref.set(data); },
      remove: function () { return ref.delete(); },
    };
  };
  api.signIn = function () {
    return libs.then(function (fb) {
      var provider = new fb.auth.GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      return fb.auth().signInWithPopup(provider).catch(function (e) {
        if (e && (e.code === 'auth/popup-blocked' || e.code === 'auth/operation-not-supported-in-this-environment')) return fb.auth().signInWithRedirect(provider);
        if (e && (e.code === 'auth/popup-closed-by-user' || e.code === 'auth/cancelled-popup-request')) return null;
        throw e;
      });
    });
  };
  api.signOut = function () { return libs.then(function (fb) { return fb.auth().signOut(); }); };
  api.wipe = function (doc) {
    return (doc && doc.remove ? doc.remove() : Promise.resolve())
      .then(function () { return api.signOut(); })
      .catch(function () { return api.signOut(); });
  };
  window.rtmCloud = api;
})();
