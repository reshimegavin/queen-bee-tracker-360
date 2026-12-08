export interface ObjectiveItem {
  id: string;
  title: string;
  description: string;
  icon: "flame" | "camera" | "shield" | "clock" | "backpack";
}

export interface HardwareItem {
  id: string;
  name: string;
  role: string;
  description: string;
  image: string;
}

export interface BomItem {
  slNo: number;
  item: string;
  costInr: string;
}

export interface WorkingStep {
  step: number;
  title: string;
  subtitle: string;
  description: string;
}

export interface ApplicationItem {
  id: string;
  title: string;
  description: string;
  icon: "crown" | "activity" | "eye" | "shield" | "hexagon" | "layers" | "droplets";
}

export interface TrialRecord {
  trialId: string;
  boxLabel: string;
  traditional: {
    queenDetectionMin: number;
    queenCellMin: number;
    larvaInspection: string;
    totalTimeMin: number;
    smokingMin: number;
    smokeAmount: string;
    beeBehavior: string;
  };
  tracker360: {
    queenDetectionMin: number;
    queenCellMin: number;
    larvaInspection: string;
    totalTimeMin: number;
    smokingMin: number;
    smokeAmount: string;
    beeBehavior: string;
  };
}

export interface AdvantageItem {
  title: string;
  description: string;
  icon:
    | "sparkles"
    | "crown"
    | "video"
    | "wind"
    | "hand"
    | "luggage"
    | "timer"
    | "wallet"
    | "leaf";
}

export interface RoadmapItem {
  id: number;
  title: string;
  description: string;
  category: string;
}

export interface GalleryPhoto {
  id: string;
  src: string;
  title: string;
  caption: string;
  category: "Hardware" | "Field Trials" | "Expert Guidance" | "AI Detection";
}

export interface SampleImageOption {
  id: string;
  label: string;
  hint: string;
  path: string;
}

export const NAV_LINKS = [
  { label: "Home", href: "#home" },
  { label: "About", href: "#about" },
  { label: "Hardware", href: "#hardware" },
  { label: "Working", href: "#working" },
  { label: "AI Detection", href: "#ai-detection", highlight: true },
  { label: "Applications", href: "#applications" },
  { label: "Field Trials", href: "#field-trials" },
  { label: "Comparison", href: "#comparison" },
  { label: "Gallery", href: "#gallery" },
];

export const OBJECTIVES: ObjectiveItem[] = [
  {
    id: "smoke",
    title: "Continuous Regulated Smoke",
    description:
      "Produce continuous, regulated smoke to calm the bees gently without overwhelming or harming the colony.",
    icon: "flame",
  },
  {
    id: "camera",
    title: "Camera-Assisted Observation",
    description:
      "Integrate a compact camera and display for Queen Bee identification and clear hive activity observation.",
    icon: "camera",
  },
  {
    id: "safety",
    title: "Improved Beekeeper Safety",
    description:
      "Keep colonies calmer during inspection to improve beekeeper safety and reduce the risk of stings.",
    icon: "shield",
  },
  {
    id: "time",
    title: "Faster Hive Inspection",
    description:
      "Save valuable field time during hive inspection—reducing average check time to roughly 5 minutes per box.",
    icon: "clock",
  },
  {
    id: "portable",
    title: "Lightweight & Field-Portable",
    description:
      "Create a lightweight, battery-powered, portable device inside a custom carry bag suitable for apiary fieldwork.",
    icon: "backpack",
  },
];

export const HARDWARE_COMPONENTS: HardwareItem[] = [
  {
    id: "electrical-smoker",
    name: "Electrical Smoker",
    role: "Controlled Smoke Chamber",
    description:
      "Produces mild, continuous smoke to help calm the bees during hive inspection using eco-friendly dried cow dung cakes, wood powder, and coir inside a protective steel chamber.",
    image: "/images/hardware/electrical-smoker.jpg",
  },
  {
    id: "blower",
    name: "Blower",
    role: "Steady Airflow Drive",
    description:
      "Electric blower unit mounted to the smoker housing that supports steady movement of smoke through the nozzle without manual hand-pumping.",
    image: "/images/hardware/blower-assembly.jpg",
  },
  {
    id: "smoke-regulator",
    name: "Smoke Regulator",
    role: "Precision Output Control",
    description:
      "Regulator dial and dedicated control switches let the beekeeper adjust the amount of smoke released, avoiding excessive smoke that disturbs the colony.",
    image: "/images/hardware/complete-setup.jpg",
  },
  {
    id: "camera-display",
    name: "Camera with Display",
    role: "Visual Hive Observation",
    description:
      "Reverse-gear inspection camera probe connected to a portable screen, allowing the beekeeper to observe frames, brood, eggs, and identify the queen bee clearly.",
    image: "/images/hardware/camera-display.jpg",
  },
  {
    id: "battery",
    name: "Battery Power Supply",
    role: "Portable Field Energy",
    description:
      "Rechargeable multi-cell battery pack (4 × 2500mAh cells) providing portable power for both the electric blower and camera display during apiary visits.",
    image: "/images/hardware/battery-and-kit.jpg",
  },
  {
    id: "bee-box-frame",
    name: "Bee Box Frame",
    role: "Colony Habitat & Target",
    description:
      "Represents the natural hive environment where worker bees live, honey is stored, brood develops, and the queen bee lays eggs across honeycomb cells.",
    image: "/images/hardware/bee-frame.jpg",
  },
];

export const PROTOTYPE_BOM: BomItem[] = [
  { slNo: 1, item: "Camera with display", costInr: "1,500.00" },
  { slNo: 2, item: "Holder", costInr: "65.00" },
  { slNo: 3, item: "Blower", costInr: "250.00" },
  { slNo: 4, item: "Switch (2)", costInr: "20.00" },
  { slNo: 5, item: "Regulator", costInr: "50.00" },
  { slNo: 6, item: "Steel handle", costInr: "150.00" },
  { slNo: 7, item: "Steel jug", costInr: "450.00" },
];

export const WORKING_STEPS: WorkingStep[] = [
  {
    step: 1,
    title: "Switch On the Smoker",
    subtitle: "Ignition & Fuel Preparation",
    description:
      "Dried cow dung cakes and coir are lit inside the stainless-steel chamber, and the electrical smoker begins producing mild, eco-friendly smoke.",
  },
  {
    step: 2,
    title: "Regulated Smoke",
    subtitle: "Controlled Airflow",
    description:
      "The electric blower and regulator work together to maintain a steady, controlled flow of light smoke so bees remain calm without harming or agitating the colony.",
  },
  {
    step: 3,
    title: "Camera Observation",
    subtitle: "Non-Intrusive Hive View",
    description:
      "The inspection camera is guided into the hive box, displaying frames, brood, eggs, and bee activity clearly on the portable monitor.",
  },
  {
    step: 4,
    title: "Queen Bee Identification",
    subtitle: "AI Image Analysis",
    description:
      "Captured or uploaded hive frame images are analyzed by the preserved YOLOv8 Queen Bee detection model to locate the Queen Bee and report confidence scores.",
  },
  {
    step: 5,
    title: "Hive Inspection",
    subtitle: "Safe Colony Management",
    description:
      "With bees calm and the queen located, the beekeeper inspects brood health, queen cells, and colony status safely and efficiently.",
  },
];

export const APPLICATIONS: ApplicationItem[] = [
  {
    id: "queen-id",
    title: "Queen Bee Identification",
    description:
      "Helps beekeepers locate the queen bee quickly among dense clusters of worker bees during routine hive inspection.",
    icon: "crown",
  },
  {
    id: "hive-monitoring",
    title: "Hive Monitoring",
    description:
      "Supports regular observation of colony activity, movement, and overall box health with minimal colony disruption.",
    icon: "activity",
  },
  {
    id: "brood-eggs",
    title: "Brood and Egg Observation",
    description:
      "The camera system helps inspect brood patterns and female eggs clearly, supporting timely colony splitting or egg transfer.",
    icon: "eye",
  },
  {
    id: "safer-inspection",
    title: "Safer Hive Inspection",
    description:
      "Regulated, mild smoke keeps bees calmer and reduces stinging risk, making hive checks safer—even during rainy-season feeding.",
    icon: "shield",
  },
  {
    id: "queen-cells",
    title: "Queen Cell Observation",
    description:
      "Enables checking queen cells underneath frames without roughly pulling apart the hive or injuring the queen.",
    icon: "hexagon",
  },
  {
    id: "colony-management",
    title: "Colony Management",
    description:
      "Helps spot early signs of larval issues or wax moth infestation and supports preventing queen migration/absconding.",
    icon: "layers",
  },
  {
    id: "honey-production",
    title: "Honey Production Management",
    description:
      "Faster, less stressful inspections help maintain healthy, productive colonies—supporting sustainable honey harvesting.",
    icon: "droplets",
  },
];

export const FIELD_TRIALS: TrialRecord[] = [
  {
    trialId: "TN1",
    boxLabel: "Box No. 1",
    traditional: {
      queenDetectionMin: 10,
      queenCellMin: 10,
      larvaInspection: "No infection",
      totalTimeMin: 20,
      smokingMin: 5,
      smokeAmount: "Mild",
      beeBehavior: "Aggressive",
    },
    tracker360: {
      queenDetectionMin: 2,
      queenCellMin: 2,
      larvaInspection: "No infection",
      totalTimeMin: 4,
      smokingMin: 1,
      smokeAmount: "Mild",
      beeBehavior: "Calm",
    },
  },
  {
    trialId: "TN2",
    boxLabel: "Box No. 2",
    traditional: {
      queenDetectionMin: 15,
      queenCellMin: 5,
      larvaInspection: "20 min",
      totalTimeMin: 30,
      smokingMin: 2,
      smokeAmount: "Mild",
      beeBehavior: "Calm",
    },
    tracker360: {
      queenDetectionMin: 5,
      queenCellMin: 2,
      larvaInspection: "10 min",
      totalTimeMin: 17,
      smokingMin: 3,
      smokeAmount: "Mild",
      beeBehavior: "Calm",
    },
  },
  {
    trialId: "TN3",
    boxLabel: "Box No. 3",
    traditional: {
      queenDetectionMin: 7,
      queenCellMin: 5,
      larvaInspection: "No infection",
      totalTimeMin: 12,
      smokingMin: 2,
      smokeAmount: "Excess",
      beeBehavior: "No movement",
    },
    tracker360: {
      queenDetectionMin: 3,
      queenCellMin: 1,
      larvaInspection: "No infection",
      totalTimeMin: 4,
      smokingMin: 5,
      smokeAmount: "Mild",
      beeBehavior: "Calm",
    },
  },
  {
    trialId: "TN4",
    boxLabel: "Box No. 4",
    traditional: {
      queenDetectionMin: 12,
      queenCellMin: 5,
      larvaInspection: "10 min",
      totalTimeMin: 27,
      smokingMin: 2,
      smokeAmount: "Mild",
      beeBehavior: "Aggressive",
    },
    tracker360: {
      queenDetectionMin: 5,
      queenCellMin: 1,
      larvaInspection: "5 min",
      totalTimeMin: 11,
      smokingMin: 5,
      smokeAmount: "Mild",
      beeBehavior: "Calm",
    },
  },
  {
    trialId: "TN5",
    boxLabel: "Box No. 5",
    traditional: {
      queenDetectionMin: 8,
      queenCellMin: 6,
      larvaInspection: "12 min",
      totalTimeMin: 26,
      smokingMin: 3,
      smokeAmount: "Mild",
      beeBehavior: "Aggressive",
    },
    tracker360: {
      queenDetectionMin: 2,
      queenCellMin: 2,
      larvaInspection: "5 min",
      totalTimeMin: 9,
      smokingMin: 6,
      smokeAmount: "Mild",
      beeBehavior: "Calm",
    },
  },
];

export const FIELD_FEEDBACK_NOTES = [
  "Beekeepers suggested adding a separate switch for easier one-handed operation during hive checks.",
  "Field users recommended using a pocket-sized rechargeable battery pack for improved mobility.",
  "These updates made the device lightweight, easy to carry in a custom bag, and simple to move from one beehive to another.",
];

export const COMPARISON_ROWS = [
  {
    aspect: "Smoke Generation",
    conventional: "Manual hand-pump smoker that requires continuous physical pumping.",
    tracker360: "Electrical smoker with blower-assisted airflow for effortless operation.",
  },
  {
    aspect: "Smoke Regulation",
    conventional: "Less control over smoke release; smoke stops quickly or releases in excess.",
    tracker360: "Regulated smoke release with knob control for steady, mild output over longer periods.",
  },
  {
    aspect: "Queen Bee Location",
    conventional: "Difficulty locating the queen visually; opening frames can cause the queen to abscond.",
    tracker360: "Camera-assisted observation combined with AI-supported Queen Bee identification.",
  },
  {
    aspect: "Colony Temperament",
    conventional: "Higher bee aggression and greater risk of stings during handling.",
    tracker360: "Controlled, mild smoke keeps bees calmer and reduces fear of stings.",
  },
  {
    aspect: "Inspection Time",
    conventional: "Longer hive inspection time (around 15–30 minutes per box; ~20 boxes/day).",
    tracker360: "Saves inspection time (~5 minutes average per box; up to ~100 boxes/day reported).",
  },
  {
    aspect: "Portability",
    conventional: "Bulkier manual tools that are harder to carry across multiple field hives.",
    tracker360: "Portable battery-powered design with a custom carry bag for accessories.",
  },
];

export const ADVANTAGES: AdvantageItem[] = [
  {
    title: "Easier Hive Inspection",
    description:
      "Inspect the condition of the bee box thoroughly—even checking queen cells beneath frames without fully dismantling the hive.",
    icon: "sparkles",
  },
  {
    title: "Queen Bee Identification",
    description:
      "Combines close-range camera visibility with AI-assisted image detection to help spot the queen bee faster and prevent accidental injury.",
    icon: "crown",
  },
  {
    title: "Camera-Assisted Observation",
    description:
      "Observe colony activity, brood, female eggs, and early moth or pest intrusion clearly on a dedicated display.",
    icon: "video",
  },
  {
    title: "Controlled Smoke Release",
    description:
      "Electric blower and smoke regulator deliver gentle, consistent smoke rather than harsh bursts that agitate bees.",
    icon: "wind",
  },
  {
    title: "Reduced Physical Effort",
    description:
      "Eliminates repetitive hand-pumping fatigue, making beekeeping more user-friendly across long apiary inspection sessions.",
    icon: "hand",
  },
  {
    title: "Portable Design",
    description:
      "Powered by rechargeable cells and organized in a custom-tailored shoulder bag holding the lighter, knife, charger, and camera.",
    icon: "luggage",
  },
  {
    title: "Time-Saving Inspection",
    description:
      "Field observations showed inspection time dropping to around 5 minutes per box, significantly increasing daily hive coverage.",
    icon: "timer",
  },
  {
    title: "Cost-Effective Construction",
    description:
      "Built using accessible mechanical and electronic components totaling ₹2,485 INR for the physical prototype.",
    icon: "wallet",
  },
  {
    title: "Eco-Conscious Smoke Fuel",
    description:
      "Uses a natural blend of dried cow dung cakes, wood powder, and coconut coir that burns slowly and produces clean, mild smoke.",
    icon: "leaf",
  },
];

export const FUTURE_ROADMAP: RoadmapItem[] = [
  {
    id: 1,
    title: "On-Device Display Highlighting",
    description:
      "Highlight the detected Queen Bee directly in real time on the portable hardware camera display.",
    category: "Hardware + Edge AI",
  },
  {
    id: 2,
    title: "Extended Battery Capacity",
    description:
      "Improve charging and battery capacity for longer uninterrupted field usage across large apiaries.",
    category: "Power System",
  },
  {
    id: 3,
    title: "Rotating Inspection Camera",
    description:
      "Introduce a rotating camera head to capture wider multi-angle views inside tight hive frames.",
    category: "Optics & Mechanics",
  },
  {
    id: 4,
    title: "High-Resolution Precision Cameras",
    description:
      "Integrate higher-resolution, light-sensitive cameras for clearer observation of eggs, larvae, and queen cells.",
    category: "Imaging Upgrade",
  },
  {
    id: 5,
    title: "Enhanced AI Queen Detection",
    description:
      "Expand training datasets across more hive lighting conditions and bee colonies to continuously improve detection accuracy.",
    category: "Machine Learning",
  },
  {
    id: 6,
    title: "IoT Beekeeping Consultancy & Monitoring",
    description:
      "Explore an IoT-enabled consultancy and monitoring package for remote colony health tracking and expert guidance.",
    category: "Connected Apiary",
  },
];

export const GALLERY_PHOTOS: GalleryPhoto[] = [
  {
    id: "demo-smoke",
    src: "/images/hero-demo.jpg",
    title: "Queen Bee Tracker 360 Live Demonstration",
    caption:
      "Inventor demonstrating controlled smoke output alongside the bee box, LCD display, and portable battery unit.",
    category: "Hardware",
  },
  {
    id: "table-kit",
    src: "/images/hardware/complete-setup.jpg",
    title: "Complete Hardware Assembly",
    caption:
      "Stainless-steel electrical smoker, camera probe, LCD monitor, 4-cell battery pack, and basket of dried cow dung cakes.",
    category: "Hardware",
  },
  {
    id: "elec-smoker",
    src: "/images/hardware/electrical-smoker.jpg",
    title: "Electrical Smoker & Protective Cage",
    caption:
      "Steel jug smoker fitted with protective wire guard, blower fan mount, and regulator wiring.",
    category: "Hardware",
  },
  {
    id: "live-cam-hive",
    src: "/images/gallery/live-camera-hive.jpg",
    title: "Camera Display at the Beehive",
    caption:
      "Live internal hive view displayed on the portable monitor during outdoor field testing.",
    category: "Field Trials",
  },
  {
    id: "gkvk-1",
    src: "/images/gallery/gkvk-field-trial-1.jpg",
    title: "Field Trial at UAS GKVK, Bangalore",
    caption:
      "Testing camera-assisted queen and brood inspection in a live blue beehive box at GKVK Bangalore.",
    category: "Field Trials",
  },
  {
    id: "gkvk-2",
    src: "/images/gallery/gkvk-field-trial-2.jpg",
    title: "Live Frame Display Review at GKVK",
    caption:
      "Inspecting colony frames through the handheld display alongside Dr. K.T. Vijayakumar's research team.",
    category: "Field Trials",
  },
  {
    id: "field-smoke",
    src: "/images/gallery/field-smoking.jpg",
    title: "Outdoor Apiary Smoke Testing",
    caption:
      "Applying gentle, regulated smoke to an outdoor wooden hive box during field validation.",
    category: "Field Trials",
  },
  {
    id: "hive-yard",
    src: "/images/gallery/hive-inspection-yard.jpg",
    title: "Apiary Hive Box Inspection",
    caption:
      "On-site colony evaluation at a backyard apiary box mounted on a protective stand.",
    category: "Field Trials",
  },
  {
    id: "electronics",
    src: "/images/gallery/electronics-assembly.jpg",
    title: "Electronics & Prototype Workbench",
    caption:
      "Assembling and testing wiring, multimeter checks, and smoker hardware at the engineering lab.",
    category: "Hardware",
  },
  {
    id: "steel-factory",
    src: "/images/gallery/steel-factory-handle.jpg",
    title: "Steel Handle Fabrication",
    caption:
      "Fabricating and fitting the stainless-steel smoker handle at the workshop.",
    category: "Hardware",
  },
  {
    id: "cow-dung",
    src: "/images/gallery/cow-dung-cakes.jpg",
    title: "Natural Smoke Fuel Preparation",
    caption:
      "Sun-dried cow dung cakes prepared with wood powder and coir for mild, eco-conscious smoke.",
    category: "Hardware",
  },
  {
    id: "queen-cell",
    src: "/images/gallery/queen-cell-comb.jpg",
    title: "Queen Cell & Honeycomb Specimen",
    caption:
      "Examining natural honeycomb structure and queen cells during beekeeping outreach.",
    category: "Field Trials",
  },
  {
    id: "vcet-guidance",
    src: "/images/gallery/vcet-guidance.jpg",
    title: "Technical Review with Dr. Manujesh B.J.",
    caption:
      "Reviewing the electrical smoker and camera monitor with Prof. & Head of Mechanical Engineering, VCET Puttur.",
    category: "Expert Guidance",
  },
  {
    id: "gkvk-lab",
    src: "/images/gallery/gkvk-lab-visit.jpg",
    title: "Visit to Honey Quality Testing Lab, GKVK",
    caption:
      "At the Honey Quality Testing Laboratory, University of Agricultural Sciences, GKVK Bangalore.",
    category: "Expert Guidance",
  },
  {
    id: "trainer",
    src: "/images/gallery/beekeeper-trainer.jpg",
    title: "Field Guidance with Beekeeping Trainer",
    caption:
      "Presenting the Queen Bee Tracker 360 prototype with beekeeping trainer Mr. Radhakrishna Koodi.",
    category: "Expert Guidance",
  },
  {
    id: "ai-det",
    src: "/images/gallery/ai-detection-result.jpg",
    title: "YOLOv8 Queen Bee AI Detection Output",
    caption:
      "Actual inference output from the preserved YOLOv8 model (best.pt) highlighting the Queen Bee at 87% confidence.",
    category: "AI Detection",
  },
];

export const SAMPLE_TEST_IMAGES: SampleImageOption[] = [
  {
    id: "sample-queen-1",
    label: "Colony Frame #1 (Queen Present)",
    hint: "Dense honeybee comb with Queen Bee",
    path: "/images/samples/sample-queen-1.jpg",
  },
  {
    id: "sample-queen-2",
    label: "Colony Frame #2 (Test Split)",
    hint: "Roboflow test frame with Queen Bee",
    path: "/images/samples/sample-queen-2.jpg",
  },
  {
    id: "sample-workers",
    label: "Colony Frame #3 (Field Comb)",
    hint: "Hive frame held by beekeeper",
    path: "/images/samples/sample-workers-only.jpg",
  },
];
