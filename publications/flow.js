// One day has 1,440 minutes. Equal inflow and outflow keep storage constant.
const rate = document.querySelector("#rate");
const label = document.querySelector("#rpm");
const volume = document.querySelector("#volume");
function updateFlow() {
  const gpm = Number(rate.value);
  label.value = gpm + " gal/min";
  volume.textContent = (gpm * 24 * 60).toLocaleString("en-US") + " gallons";
  rate.setAttribute("aria-valuetext", gpm + " gallons per minute");
}
rate.disabled = false;
rate.addEventListener("input", updateFlow);
updateFlow();
