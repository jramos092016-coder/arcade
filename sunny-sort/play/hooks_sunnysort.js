/* Sunny Sort portal hook. Gameplay starts when the player presses Play. */
window.onPortalReady = function () {
  if (window.SS && typeof SS.onPortalReady === "function") SS.onPortalReady();
  else if (window.Portal) Portal.gameplayStart();
};
