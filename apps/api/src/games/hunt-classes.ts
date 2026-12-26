import type { HuntObjectId } from "@ie307/contracts";

/** Which of the 366 Objects365 classes of the detector count as each object. */
export const HUNT_CLASSES: Record<HuntObjectId, readonly number[]> = {
  // Sneakers, Other Shoes, Leather Shoes, Boots, High Heels
  shoes: [2, 4, 23, 30, 58],
  // Slippers, Sandals
  slippers: [46, 52],
  // Chair, Stool
  chair: [3, 48],
  // Desk, Dinning Table, Coffee Table, Side Table
  table: [10, 99, 168, 169],
  // Hat
  hat: [5],
  // Glasses
  glasses: [8],
  // Bottle
  bottle: [9],
  // Cup
  cup: [11],
  // Handbag/Satchel, Backpack, Briefcase
  bag: [14, 39, 195],
  // Plate
  plate: [16],
  // Bowl/Basin
  bowl: [27],
  // Book
  book: [19],
  // Storage box
  box: [21],
  // Flower
  flower: [24],
  // Pillow
  pillow: [29],
  // Umbrella
  umbrella: [40],
  // Clock, Watch
  clock: [95, 43],
  // Trash bin Can
  trashCan: [45],
  // Couch
  sofa: [51],
  // Basket
  basket: [53],
  // Pen/Pencil, Marker
  pen: [55, 171],
  // Cell Phone, Telephone
  phone: [62, 124],
  // Towel
  towel: [70],
  // Stuffed Toy
  toy: [71],
  // Laptop
  computer: [74],
  // Monitor/TV
  screen: [38],
  // Bed
  bed: [76],
  // Mirror, Cosmetics Mirror
  mirror: [80, 363],
  // Apple
  apple: [83],
  // Banana
  banana: [113],
  // Fork
  fork: [89],
  // Spoon
  spoon: [94],
  // Chopsticks
  chopsticks: [163],
  // Pot
  pot: [96],
  // Hanger
  hanger: [101],
  // Keyboard
  keyboard: [107],
  // Mouse
  mouse: [116],
  // Fan
  fan: [111],
  // Remote
  remote: [133],
  // Refrigerator
  fridge: [134],
  // Tissue, Napkin, Toilet Paper
  tissue: [226, 103, 161],
  // Toothbrush
  toothbrush: [227],
  // Egg
  egg: [186],
  // Key
  key: [252],
  // Wallet/Purse
  wallet: [239],
  // Head Phone, earphone
  headphones: [126, 208],
  // Lamp
  lamp: [7],
};
