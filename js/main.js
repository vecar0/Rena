// 진입점. ?demo=events면 연출 데모 하네스를 띄운다.
const params = new URLSearchParams(location.search);
if (params.has('demo')) import('./demo.js');
