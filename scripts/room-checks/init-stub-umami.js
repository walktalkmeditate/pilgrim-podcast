window.umami = { track: (name, props) => { (window.__events = window.__events || []).push([name, props]); } };
