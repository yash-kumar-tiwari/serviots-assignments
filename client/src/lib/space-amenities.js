/**
 * Curated coworking amenities — shared by admin checkboxes and public display.
 * Values are stable snake_case keys stored on Space.amenities.
 */
export const SPACE_AMENITIES = [
  // Connectivity & power
  { id: "wifi", label: "High-speed Wi-Fi", category: "Connectivity" },
  { id: "power_outlet", label: "Power outlets", category: "Connectivity" },
  { id: "usb_c_charging", label: "USB-C charging", category: "Connectivity" },
  { id: "ethernet", label: "Ethernet port", category: "Connectivity" },

  // Displays & AV
  { id: "monitor", label: "Monitor", category: "Displays & AV" },
  { id: "dual_monitors", label: "Dual monitors", category: "Displays & AV" },
  { id: "tv_screen", label: "TV screen", category: "Displays & AV" },
  { id: "projector", label: "Projector", category: "Displays & AV" },
  { id: "video_conferencing", label: "Video conferencing", category: "Displays & AV" },
  { id: "speakerphone", label: "Speakerphone", category: "Displays & AV" },
  { id: "sound_system", label: "Sound system", category: "Displays & AV" },
  { id: "webcam", label: "Webcam", category: "Displays & AV" },

  // Comfort & furniture
  { id: "ergonomic_chair", label: "Ergonomic chair", category: "Comfort" },
  { id: "standing_desk", label: "Standing desk", category: "Comfort" },
  { id: "air_conditioning", label: "Air conditioning", category: "Comfort" },
  { id: "natural_light", label: "Natural light", category: "Comfort" },
  { id: "window_view", label: "Window view", category: "Comfort" },
  { id: "noise_cancelling_headphones", label: "Noise-cancelling headphones", category: "Comfort" },
  { id: "headphones", label: "Headphones", category: "Comfort" },

  // Collaboration
  { id: "whiteboard", label: "Whiteboard", category: "Collaboration" },
  { id: "flipchart", label: "Flipchart", category: "Collaboration" },
  { id: "meeting_table", label: "Meeting table", category: "Collaboration" },
  { id: "phone_booth", label: "Phone booth access", category: "Collaboration" },

  // Facilities
  { id: "printer", label: "Printer / scanner", category: "Facilities" },
  { id: "lockers", label: "Lockers", category: "Facilities" },
  { id: "coffee", label: "Coffee / tea", category: "Facilities" },
  { id: "kitchen_access", label: "Kitchen access", category: "Facilities" },
  { id: "water_dispenser", label: "Water dispenser", category: "Facilities" },
  { id: "restroom_nearby", label: "Restroom nearby", category: "Facilities" },
  { id: "wheelchair_accessible", label: "Wheelchair accessible", category: "Facilities" },
  { id: "parking", label: "Parking", category: "Facilities" },
  { id: "bike_storage", label: "Bike storage", category: "Facilities" },
];

export const SPACE_AMENITY_IDS = SPACE_AMENITIES.map((a) => a.id);

export function getAmenityById(id) {
  return SPACE_AMENITIES.find((a) => a.id === id) || null;
}

export function groupAmenitiesByCategory(list = SPACE_AMENITIES) {
  const groups = [];
  const map = new Map();
  for (const item of list) {
    if (!map.has(item.category)) {
      const group = { category: item.category, items: [] };
      map.set(item.category, group);
      groups.push(group);
    }
    map.get(item.category).items.push(item);
  }
  return groups;
}
