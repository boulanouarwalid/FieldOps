export const colors = {
  blue: '#1155ed', blueDark: '#063fd3', navy: '#0b1533', slate: '#546581',
  muted: '#66758f', surface: '#ffffff', background: '#f7f9fc', pale: '#f0f3f9', line: '#e5ebf5',
  green: '#007444', greenBg: '#e8f6ef', orange: '#b94b00', orangeBg: '#fff2e5',
  red: '#c51e39', redBg: '#fdebeb', violet: '#5740c9', violetBg: '#f0edff',
};

export const statuses = {
  CREATED: ['Created', colors.slate, colors.pale, 'ellipse-outline'],
  ASSIGNED: ['Assigned', colors.green, colors.greenBg, 'lock-closed-outline'],
  ACCEPTED: ['Accepted', colors.blueDark, '#eaf0ff', 'checkmark-circle-outline'],
  IN_PROGRESS: ['In Progress', colors.orange, colors.orangeBg, 'time-outline'],
  COMPLETED: ['Completed', colors.green, colors.greenBg, 'checkmark-circle-outline'],
  VALIDATED: ['Validated', colors.green, colors.greenBg, 'shield-checkmark-outline'],
};

export const priorities = {
  LOW: ['Low', colors.slate, colors.pale, 'remove'],
  MEDIUM: ['Medium', colors.blueDark, '#eaf0ff', 'remove'],
  HIGH: ['High', colors.orange, colors.orangeBg, 'chevron-up'],
  URGENT: ['Urgent', colors.red, colors.redBg, 'warning-outline'],
};

export const tabsFor = (supervisor) => supervisor
  ? [['home', 'Home', 'home'], ['missions', 'Missions', 'clipboard'], ['team', 'Team', 'people'], ['profile', 'Profile', 'person']]
  : [['home', 'Home', 'home'], ['missions', 'Orders', 'clipboard'], ['map', 'Map', 'map'], ['profile', 'Profile', 'person']];

export const orderCode = (id) => 'WO-' + String(id).padStart(4, '0');
export const dateLabel = (value) => value
  ? new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(new Date(value))
  : 'Not scheduled';
export const coordinatesOf = (item) => item?.latitude == null || item?.longitude == null
  ? null
  : { latitude: item.latitude, longitude: item.longitude };
