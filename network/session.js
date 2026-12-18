export { NET };

let NET;
export function initNetworkSession() {
  NET = { role: null, sndq: [] };
}
