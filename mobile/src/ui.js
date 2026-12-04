import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { colors, dateLabel, orderCode, priorities, statuses } from './theme';

export const ui = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.background },
  inset: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 22, gap: 14 },
  title: { color: colors.navy, fontSize: 25, fontWeight: '800', letterSpacing: -0.65 },
  heading: { color: colors.navy, fontSize: 19, fontWeight: '800', letterSpacing: -0.3 },
  label: { color: colors.navy, fontSize: 14, fontWeight: '750' },
  copy: { color: colors.navy, fontSize: 15, lineHeight: 22 },
  small: { color: colors.slate, fontSize: 13, lineHeight: 18 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  stack: { gap: 10 },
  card: { backgroundColor: colors.surface, borderRadius: 17, padding: 14, borderWidth: 1, borderColor: colors.line },
  section: { gap: 9 },
  footer: { backgroundColor: colors.background, paddingHorizontal: 20, paddingTop: 10, paddingBottom: 12 },
});

export function Icon({ name, size = 21, color = colors.blue }) {
  return <Ionicons name={name} size={size} color={color} />;
}

export function Brand({ boxed = false, size = 26 }) {
  return <View style={boxed && [s.logo, { width: size * 2.1, height: size * 2.1, borderRadius: size * 0.53 }]}>
    <MaterialCommunityIcons name="hard-hat" size={size} color={boxed ? '#fff' : colors.blue} />
  </View>;
}

export function Avatar({ name, size = 36 }) {
  const initials = (name || 'FieldOps').split(/\s+/).filter(Boolean).slice(0, 2)
    .map((part) => part[0].toUpperCase()).join('');
  return <View style={[s.avatar, { width: size, height: size, borderRadius: size / 2 }]}>
    <Text style={{ color: colors.blueDark, fontSize: size * 0.33, fontWeight: '800' }}>{initials}</Text>
  </View>;
}

export function Button({ title, onPress, icon, kind = 'primary', busy, disabled, style }) {
  const secondary = kind === 'secondary';
  const tint = secondary ? colors.blueDark : '#fff';
  return <Pressable accessibilityRole="button" accessibilityLabel={title} disabled={busy || disabled}
    onPress={onPress} style={({ pressed }) => [
      s.button, secondary && s.secondary, kind === 'success' && s.success,
      (pressed || disabled || busy) && { opacity: 0.65 }, style,
    ]}>
    {busy ? <ActivityIndicator color={tint} /> : <>
      {icon && <Icon name={icon} color={tint} size={18} />}
      <Text style={[s.buttonLabel, { color: tint }]}>{title}</Text>
    </>}
  </Pressable>;
}

export function IconButton({ icon, label, onPress, color = colors.blue, style }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
    style={({ pressed }) => [s.iconButton, pressed && { opacity: 0.6 }, style]}>
    <Icon name={icon} color={color} />
  </Pressable>;
}

export function Header({ title, back, action, large = false, tone }) {
  const dark = tone === "blue" || tone === "dark";
  return <View style={[s.header, dark && { backgroundColor: tone === 'dark' ? colors.navy : colors.blueDark }]}>
    {back && <IconButton label="Back" icon="arrow-back" onPress={back} color={dark ? '#fff' : colors.navy} style={s.back} />}
    <Text style={[large ? ui.title : ui.heading, s.headerTitle, back && s.centeredTitle, dark && { color: '#fff' }]}
      numberOfLines={1} accessibilityRole="header">{title}</Text>
    {action || (back && <View style={s.headerSpacer} />)}
  </View>;
}

export function Banner({ profile, onProfile, onActivity, supervisor }) {
  const dark = profile.role === "SUPERVISOR";
  return <View style={[s.header, { justifyContent: 'space-between' }, dark && s.darkBanner]}>
    <View style={ui.row}>
      <Brand boxed size={16} />
      <View>
        <Text style={[s.wordmark, dark && { color: "#fff" }]}>FieldOps</Text>
        <Text style={[s.role, dark && { color: "#c9d8f5" }]}>{supervisor ? profile.role === 'ADMIN' ? 'Admin' : 'Supervisor' : 'Technician'}</Text>
      </View>
    </View>
    {dark ? <IconButton icon="notifications-outline" label="Sync and activity" color="#fff"
      style={s.darkAction} onPress={onActivity} />
      : <Pressable accessibilityRole="button" accessibilityLabel="Profile" onPress={onProfile}>
        {profile.role === 'ADMIN' ? <View style={s.adminBadge}><Icon name="person-outline" size={14} />
          <Text style={s.adminText}>Admin</Text></View> : <Avatar name={profile.fullName} />}
      </Pressable>}
  </View>;
}

export function Field({ label, icon, tail, multiline, light = false, style, ...input }) {
  return <View style={s.fieldGroup}>
    {label && <Text style={ui.label}>{label}</Text>}
    <View style={[s.field, multiline && s.multiline, light && s.lightField, style]}>
      {icon && <Icon name={icon} color={light ? '#fff' : colors.slate} size={17} />}
      <TextInput {...input} accessibilityLabel={input.accessibilityLabel || label || input.placeholder}
        multiline={multiline} placeholderTextColor={light ? '#e1ecff' : colors.muted}
        style={[s.input, light && { color: '#fff' }, multiline && { textAlignVertical: 'top', paddingTop: 12 }]} />
      {tail}
    </View>
  </View>;
}

export function Chip({ value, group = 'status' }) {
  const [label, pigment, background, icon] = (group === 'priority' ? priorities : statuses)[value]
    || [value, colors.slate, colors.pale, 'ellipse-outline'];
  return <View style={[s.chip, { backgroundColor: background }]}>
    <Icon name={icon} color={pigment} size={11} />
    <Text style={[s.chipText, { color: pigment }]}>{label}</Text>
  </View>;
}

export function Filter({ label, active, onPress }) {
  return <Pressable accessibilityRole="button" accessibilityState={{ selected: active }} onPress={onPress}
    style={[s.filter, active && s.activeFilter]}>
    <Text style={[s.filterText, active && { color: colors.blueDark }]}>{label}</Text>
  </Pressable>;
}

export function MissionCard({ mission, onPress, assignee, highlighted = false }) {
  const accent = statuses[mission.status]?.[1] || colors.blue;
  const late = mission.scheduledDate && Date.parse(mission.scheduledDate) < Date.now()
    && !['COMPLETED', 'VALIDATED'].includes(mission.status);
  const hasLocation = mission.latitude != null && mission.longitude != null;
  return <Pressable accessibilityRole="button" accessibilityLabel={mission.title + ', ' + orderCode(mission.id)}
    onPress={onPress} style={({ pressed }) => [ui.card, s.mission, highlighted && s.highlighted, { opacity: pressed ? 0.72 : 1 }]}>
    <View style={s.workIcon}><Icon name="clipboard-outline" size={23} /></View>
    <View style={s.missionBody}>
      <View style={s.tags}>
        <Text style={[s.code, { color: accent }]}>{orderCode(mission.id)}</Text>
        <Chip value={mission.status} />
        <Chip value={mission.priority} group="priority" />
      </View>
      <Text style={ui.label} numberOfLines={2}>{mission.title}</Text>
      {hasLocation && <View style={ui.row}>
        <Icon name="location" size={13} />
        <Text style={ui.small}>{mission.latitude.toFixed(4)}, {mission.longitude.toFixed(4)}</Text>
      </View>}
      <View style={ui.row}>
        <Icon name="calendar-outline" size={13} color={colors.muted} />
        <Text style={ui.small}>{dateLabel(mission.scheduledDate)}</Text>
        {late && <Text style={[ui.small, { color: colors.red, fontWeight: '700' }]}>Overdue</Text>}
      </View>
    </View>
    {assignee && <Avatar name={assignee} size={28} />}
    <Icon name="chevron-forward" color={colors.slate} size={15} />
  </Pressable>;
}

export function Metric({ label, value, kind = 'plain', icon }) {
  const tones = {
    plain: [colors.navy, '#edf1fd'], green: [colors.green, colors.greenBg],
    orange: [colors.orange, colors.orangeBg], red: [colors.red, colors.redBg],
  };
  const [tint, background] = tones[kind];
  return <View style={[s.metric, { backgroundColor: background }]}>
    <View style={ui.between}>
      <Text style={ui.label}>{label}</Text>
      {icon && <Icon name={icon} color={tint} size={15} />}
    </View>
    <Text style={[s.metricValue, { color: tint }]}>{value ?? '–'}</Text>
  </View>;
}

export function Ring({ value, size = 82, color = colors.green, track = '#e1e8f5', textColor = colors.navy }) {
  const count = 120;
  const thickness = Math.max(5, size * 0.085);
  const radius = (size - thickness) / 2;
  return <View accessibilityLabel={value + '% complete'} style={[s.ring, { width: size, height: size }]}>
    {Array.from({ length: count }, (_, index) => {
      const angle = index / count * Math.PI * 2 - Math.PI / 2;
      return <View key={index} style={{ position: 'absolute', width: thickness, height: thickness,
        borderRadius: thickness / 2, left: radius + Math.cos(angle) * radius,
        top: radius + Math.sin(angle) * radius, backgroundColor: index / count < value / 100 ? color : track,
        zIndex: index / count < value / 100 ? 1 : 0 }} />;
    })}
    <Text style={{ color: textColor, fontSize: size * 0.23, fontWeight: '850' }}>{value}%</Text>
  </View>;
}

export function State({ title, icon = 'clipboard-outline', body, action }) {
  return <View style={s.state}>
    <View style={s.stateIcon}><Icon name={icon} size={26} /></View>
    <Text style={ui.heading}>{title}</Text>
    {body && <Text style={[ui.small, { textAlign: 'center' }]}>{body}</Text>}
    {action}
  </View>;
}

export function Notice({ children, warning }) {
  if (!children) return null;
  return <View accessibilityRole="alert" style={[s.notice, { backgroundColor: warning ? colors.orangeBg : '#edf2ff' }]}>
    <Icon name={warning ? 'alert-circle-outline' : 'cloud-offline-outline'} size={16}
      color={warning ? colors.orange : colors.blueDark} />
    <Text style={[ui.small, { flex: 1 }]}>{children}</Text>
  </View>;
}

const s = StyleSheet.create({
  logo: { backgroundColor: colors.blue, alignItems: 'center', justifyContent: 'center' },
  avatar: { backgroundColor: '#e9effd', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#dce6fc' },
  button: { minHeight: 51, borderRadius: 15, backgroundColor: colors.blue, alignItems: 'center', justifyContent: 'center',
    flexDirection: 'row', gap: 8, paddingHorizontal: 14 },
  buttonLabel: { fontSize: 15, fontWeight: '800' },
  secondary: { backgroundColor: '#eaf0ff' },
  success: { backgroundColor: '#079761' },
  iconButton: { width: 42, height: 42, borderRadius: 13, backgroundColor: colors.pale, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { flex: 1 },
  centeredTitle: { textAlign: 'center' },
  headerSpacer: { width: 34 },
  darkBanner: { backgroundColor: colors.navy, borderBottomColor: colors.navy },
  darkAction: { backgroundColor: 'transparent' },
  adminBadge: { flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: 20,
    backgroundColor: '#eaf0ff', paddingHorizontal: 11, paddingVertical: 7 },
  adminText: { color: colors.blueDark, fontWeight: '750', fontSize: 12 },
  workIcon: { width: 43, height: 43, borderRadius: 11, backgroundColor: '#eaf1fc',
    alignItems: 'center', justifyContent: 'center', alignSelf: 'flex-start' },
  highlighted: { backgroundColor: '#edf3ff', borderColor: '#dfe9fc' },
  back: { marginLeft: -8, backgroundColor: 'transparent' },
  header: { minHeight: 67, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: colors.line },
  wordmark: { color: colors.navy, fontSize: 21, lineHeight: 23, fontWeight: '900', letterSpacing: -0.65 },
  role: { color: colors.navy, fontSize: 12, fontWeight: '650' },
  fieldGroup: { gap: 6 },
  field: { backgroundColor: colors.surface, borderWidth: 1, borderColor: '#dde6f6', borderRadius: 14,
    minHeight: 49, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 13, gap: 9 },
  lightField: { backgroundColor: '#ffffff25', borderColor: '#ffffff30' },
  input: { flex: 1, color: colors.navy, minHeight: 46, fontSize: 15, paddingVertical: 7 },
  multiline: { minHeight: 103, alignItems: 'stretch' },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: 6, paddingVertical: 3, borderRadius: 7 },
  chipText: { fontSize: 10, fontWeight: '800' },
  filter: { paddingHorizontal: 13, paddingVertical: 8, borderRadius: 14, backgroundColor: colors.pale },
  activeFilter: { backgroundColor: '#e2eaff' },
  filterText: { fontSize: 12, color: colors.navy, fontWeight: '750' },
  mission: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  missionBody: { flex: 1, gap: 7 },
  tags: { gap: 6, alignItems: 'center', flexDirection: 'row', flexWrap: 'wrap' },
  code: { fontSize: 11, fontWeight: '900', letterSpacing: 0.2 },
  metric: { borderRadius: 15, minHeight: 106, flex: 1, padding: 13, justifyContent: 'space-between' },
  metricValue: { fontSize: 30, fontWeight: '850', letterSpacing: -0.9 },
  ring: { justifyContent: 'center', alignItems: 'center' },
  state: { alignItems: 'center', gap: 8, paddingHorizontal: 20, paddingVertical: 28 },
  stateIcon: { borderRadius: 18, width: 52, height: 52, alignItems: 'center', justifyContent: 'center', backgroundColor: '#edf2ff' },
  notice: { flexDirection: 'row', gap: 7, alignItems: 'center', padding: 10, borderRadius: 11 },
});
