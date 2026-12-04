/* Connection to the Supabase database: rooms, players, events. */
(function () {
  var URL = 'https://wingrmeuswtqkgamawnb.supabase.co';
  // public "anon" key: safe to be in the page, the database only allows what the room functions allow
  var KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndpbmdybWV1c3d0cWtnYW1hd25iIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYzNDQ2NTEsImV4cCI6MjExMTkyMDY1MX0.L1saW9LGAAveYIVfaYbzqIOQ3Y3i6HdIeXnGhJsXw-M';
  var sb = window.supabase.createClient(URL, KEY, { auth: { persistSession: false, autoRefreshToken: false } });

  var NET = window.NET = { sb: sb, offset: 0 };
  NET.rpc = function (fn, args) {
    return sb.rpc(fn, args || {}).then(function (r) { if (r.error) throw r.error; return r.data; });
  };
  NET.sess = function (code) { try { return JSON.parse(localStorage.getItem('soz-room-' + code)); } catch (e) { return null; } };
  NET.save = function (code, s) { try { localStorage.setItem('soz-room-' + code, JSON.stringify(s)); } catch (e) {} };
  NET.forget = function (code) { try { localStorage.removeItem('soz-room-' + code); } catch (e) {} };
  NET.name = function (v) {
    try { if (v) localStorage.setItem('soz-name', v); return localStorage.getItem('soz-name') || ''; } catch (e) { return v || ''; }
  };
  NET.now = function () { return Date.now() + NET.offset; };
  NET.sync = function () {
    var t0 = Date.now();
    return NET.rpc('server_now').then(function (s) { var t1 = Date.now(); NET.offset = s - (t0 + t1) / 2; }).catch(function () {});
  };
  NET.load = function (code) {
    return Promise.all([
      sb.from('rooms').select('*').eq('code', code).maybeSingle(),
      sb.from('players').select('id,name,team,role,active,waiting,last_seen,joined_at,bot').eq('room', code).order('joined_at'),
      sb.from('events').select('*').eq('room', code).order('id')
    ]).then(function (r) {
      for (var i = 0; i < 3; i++) if (r[i].error) throw r[i].error;
      return { room: r[0].data, players: r[1].data || [], events: r[2].data || [] };
    });
  };
  NET.watch = function (code, onChange) {
    var ch = sb.channel('room-' + code);
    ['rooms', 'players', 'events'].forEach(function (t) {
      ch.on('postgres_changes', { event: '*', schema: 'public', table: t, filter: (t === 'rooms' ? 'code' : 'room') + '=eq.' + code }, onChange);
    });
    ch.subscribe();
    return ch;
  };
})();
