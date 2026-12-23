// Illustrative questions only. Each route is keyed to the public realm name.
export const paths = {
  'Dams': ['Reservoir','Outlet works','Downstream reach','Drinking Water','Ca','Which water intakes depend on controlled releases?'],
  'Drinking Water': ['Intake','Treatment plant','Distribution main','Energy','Fe','How would pumps keep running during a power outage?'],
  'Hazardous Waste': ['Collection','Secure transport','Treatment','Roads','Fe','Which routes can carry a regulated load?'],
  'Inland Waterways': ['River channel','Lock','Freight terminal','Ports','Fe','Where can cargo transfer to a larger vessel?'],
  'Levees': ['Riverbank','Flood barrier','Protected area','Stormwater','Ca','How can rainwater escape when the river rises?'],
  'Solid Waste': ['Collection','Sorting','Material recovery','Roads','Fe','Which roads carry loads to sorting facilities?'],
  'Stormwater': ['Street inlet','Detention basin','Outfall','Public Parks','Ca','Could open space temporarily hold runoff?'],
  'Wastewater': ['Sewer network','Treatment plant','Receiving water','Energy','Ca','Which pumps require backup power to keep flow moving?'],
  'Aviation': ['Runway','Terminal','Ground connections','Transit','Si','Can passengers reach the terminal by public transport?'],
  'Bridges': ['Approach','Bridge deck','Far bank','Roads','Fe','Where could traffic cross during deck repairs?'],
  'Ports': ['Berth','Cargo yard','Inland connection','Rail','Fe','How does freight reach a rail terminal?'],
  'Rail': ['Freight depot','Track corridor','Destination yard','Bridges','Fe','Which crossings constrain axle loads?'],
  'Roads': ['Local street','Arterial road','Interchange','Stormwater','Ca','Where does runoff from the pavement drain?'],
  'Transit': ['Neighborhood stop','Transfer station','Destination','Schools','Si','Can students reach school before the first class?'],
  'Broadband': ['Backbone','Access network','Customer equipment','Energy','Si','How long can network equipment operate on backup power?'],
  'Energy': ['Generation','Substation','Distribution grid','Broadband','Cu','Which communications links support remote monitoring?'],
  'Public Parks': ['Neighborhood','Access path','Shared space','Transit','Ca','Which stops offer an accessible route to the park?'],
  'Schools': ['Classroom','School building','Campus','Broadband','Si','How does the campus connect classrooms to the internet?']
};
export const components = {
  Fe: ['Bridges','Steel I-section','The flanges and web form a single structural section.'],
  Si: ['Schools','Glass panes','Silica is a raw material for glass used in windows.'],
  Ca: ['Wastewater','Concrete pipe','Cement binds aggregate in the wall of a concrete pipe.'],
  Cu: ['Energy','Copper winding','Insulated turns carry current around a transformer core.']
};
const q = selector => document.querySelector(selector);
const buttons = [...document.querySelectorAll('[data-deck-realm]')];
function realmButton(name) {
  return buttons.find(button => button.lastChild.textContent.trim() === name);
}
export function showComponent(symbol) {
  const [realm,label,note] = components[symbol];
  q('#component img').src = './diagrams/' + symbol + '.svg';
  q('#component figcaption').textContent = label + ' · ' + note + ' Schematic, no scale.';
  const link = q('#to-system');
  link.textContent = 'Explore ' + realm + ' →';
  const target = realmButton(realm);
  link.disabled = target.disabled;
  link.onclick = () => target.click();
}
document.addEventListener('archo-references-ready', () => {
  if (q('#to-system').textContent) q('#to-system').disabled = false;
});
export function showRealm(name) {
  const [start,middle,end,related,symbol,question] = paths[name];
  q('[data-study=realm]').textContent=name==='Bridges'?'Cross the bridge →':'Open district study';
  q('#connections').hidden = false;
  q('#service').replaceChildren(...[start,middle,end].map(label => {
    const item = document.createElement('li');
    item.textContent = label;
    return item;
  }));
  q('#dependency').textContent = question;
  q('#related').textContent = 'Follow to ' + related + ' →';
  q('#related').onclick = () => realmButton(related).click();
  const material = q('[data-matter="' + symbol + '"]');
  q('#to-matter').textContent = 'Explore ' + material.querySelector('span').textContent + ' · ' + components[symbol][1];
  q('#to-matter').disabled = material.disabled || q('#element-select').disabled;
  q('#to-matter').onclick = () => {
    material.click();
    q('[data-lens="materials"]').click();
  };
  q('#realm-detail').focus({preventScroll:true});
  q('#realm-detail').scrollIntoView({block:'start'});
}
