// [short label, heading, narrative, evidence question, element]
export const chapters={
  waste:[
    ['Collection','After the drain','A separate sewer brings used water to the inlet. Bars catch rags and debris before they can jam a pump. Grit settles in a slower channel. Dissolved substances pass through both barriers.','Compare dry and wet weather inlet flows. Groundwater and rain entering a leaky sewer compete for the same capacity.','Ca'],
    ['Settling','Gravity separates a stream','In a primary clarifier, heavier solids settle while fats float. A scraper moves sludge to a hopper. Liquid continues to aeration. Captured solids take a separate route to recovery.','A higher flow shortens the time available for settling. Check the incoming solids load and the sludge withdrawn.','Fe'],
    ['Aeration','The cost of moving air','Blowers push air through submerged diffusers. Microbes use dissolved oxygen to consume biodegradable matter and produce more biomass. An interruption in power can compromise that process.','Compare blower electricity with metered flow and oxygen readings. The energy slider is a hypothetical intensity for aeration alone.','Cu'],
    ['Clarification','A living loop','Secondary clarifiers separate biomass from water. Return sludge carries active microbes back to aeration. A smaller waste stream leaves for solids handling. Poor settling can send solids over the outlet weir.','A sludge blanket reading, return flow and effluent suspended solids reveal different parts of this balance.','Fe'],
    ['River','What the river receives','After clarification, a plant may disinfect before release. Ultraviolet light needs sufficient exposure and water clarity. The outfall carries a remaining load even when the concentration is low.','Compare flow and concentration over the same day. Actual impacts also depend on river flow, mixing and permit conditions.','Si'],
    ['Recovery','A second route for solids','In a closed digester, microbes break down organic matter without oxygen. The resulting biogas can supply heat or a generator after conditioning. Residual solids still require testing and management.','The energy example uses an independent, hypothetical fuel input. It excludes gas cleaning, auxiliary loads and heat recovery. It cannot establish energy self-sufficiency.','Fe']
  ],
  supply:[
    ['Intake','A changing source','The screen keeps large debris out of the intake. It cannot stop dissolved chemicals or pathogens. A storm upstream can change the incoming particle load faster than operators can see it.','Compare turbidity and raw-water sample results before and after rain. This surface source is independent of the illustrated wastewater outfall.','Fe'],
    ['Flocculation','Make fine particles settle','Coagulation destabilizes particles. Gentle mixing helps them collide into flocs. Gravity removes many flocs in a settling basin before the water reaches filters.','Particle size, pH and alkalinity affect this barrier. Appearance alone cannot confirm treatment.','Ca'],
    ['Filtration','Inside a filter bed','Granular media trap particles through the depth of the bed. Quartz sand contains silicon and oxygen. As material accumulates, the pressure difference across the bed increases.','Check individual filter turbidity and head loss. Backwashing creates another water stream that must be managed.','Si'],
    ['Disinfection','Time is a barrier','Baffles lengthen the flow path in a contact basin. A disinfectant needs appropriate contact with water. Dead zones and short paths can make effective contact much shorter than volume divided by flow.','The example gives nominal residence time only. Disinfectant concentration, temperature, pH and hydraulic testing matter for validation.','Ca'],
    ['Storage','Water between peaks','Covered tanks buffer differences between production and demand. An outlet can keep supplying water while the level drops. Poor mixing can leave older water in parts of the tank.','ArchoTank is in prototype development. These generic vessels and example volumes are independent of that research. No capacity, certification or performance claim is implied.','Fe'],
    ['Distribution','Energy becomes pressure','Motors drive pumps that add hydraulic head. Elevation and friction consume head before water reaches customers. A power interruption shifts the burden to storage and backup supply.','The estimate uses 1,000 kg/m³ water density, 9.81 m/s² gravity and 75% combined efficiency. Real pump curves and network losses vary.','Cu']
  ],
  casting:[
    ['Limestone','Calcium in rock','In limestone, calcium occurs in calcium carbonate, CaCO₃. The elemental calcium lattice in Matter is a reference for the element. It has a different structure and reactivity from the mineral.','The mass balance assumes pure calcium carbonate and complete decomposition. Natural stone contains other minerals.','Ca'],
    ['Kiln','Heat changes the mineral','CaCO₃ → CaO + CO₂. In cement manufacture, lime reacts with silica and other constituents to form clinker. Grinding clinker with gypsum produces a cement binder.','The calculation covers calcination alone. It excludes kiln fuel, transport and other emissions. Clinker mass differs from the lime mass.','Si'],
    ['Steel','A cage takes tension','Steel bars and circumferential ties form a cage inside the mould. Steel can carry tensile stress where concrete may crack. Cover separates the reinforcement from the environment.','Inspect bar placement and cover before casting. The exposed cage here is an assembly view, with no structural sizing.','Fe'],
    ['Casting','From paste to pipe','Cement, water and aggregate form concrete. Hydration creates binding phases, including calcium silicate hydrate. Curing helps the wall develop strength around the cage. A joint connects adjacent pipe sections.','Concrete in sewers can face acidic attack. Specify exposure protection and verify joint performance for the installation.','Ca']
  ]
};

export const trials={
  load:['Effluent concentration','mg/L',0,40,10,1,'Daily discharge load','kg/day','Flow × concentration ÷ 1,000 converts mg/L and m³/day to kg/day.'],
  air:['Blower electricity','kWh/m³',0,1,.3,.05,'Aeration electricity','kWh/day','Daily flow × electricity used per cubic metre.'],
  gas:['Biogas fuel energy','kWh/day',0,3000,1200,100,'Gross electricity','kWh/day','Fuel energy × assumed 35% electrical efficiency.'],
  time:['Active basin volume','m³',10,200,50,10,'Nominal residence','min','Volume ÷ daily flow × 1,440 minutes per day.'],
  head:['Pump head','m',5,90,30,5,'Pump electricity','kWh/day','Mass × gravity × head ÷ efficiency ÷ 3,600,000 J per kWh.'],
  stone:['Pure limestone','kg',0,1000,100,10,'Process CO₂','kg','Molar masses rounded to 100 g of carbonate yielding 56 g of lime and 44 g of CO₂.']
};
export function reading(key,flow,value){
  switch(key){
    case 'load':return flow*value/1000;
    case 'air':return flow*value;
    case 'gas':return value*.35;
    case 'time':return value/flow*1440;
    case 'head':return 1000*9.81*flow*value/.75/3600000;
    case 'stone':return value*.44;
  }
}
