import React, { useState } from 'react';
import {
  ActivityIndicator, Image, KeyboardAvoidingView, Platform, Pressable, RefreshControl, ScrollView,
  StyleSheet, Text, View,
} from 'react-native';
import { colors, dateLabel, orderCode, tabsFor } from '../theme';
import { Avatar, Banner, Brand, Button, Field, Filter, Header, Icon, IconButton, Metric, MissionCard, Notice, Ring, State, ui } from '../ui';

export function PageScroll({ children, refresh, refreshing, style }) {
  return <ScrollView keyboardShouldPersistTaps="handled" style={{ flex: 1 }}
    contentContainerStyle={[ui.inset, style]}
    refreshControl={refresh ? <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.blue} /> : undefined}>
    {children}
  </ScrollView>;
}

export function Login({ model, onSettings, onSignUp }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function signIn() {
    if (!model.server) {
      onSettings();
      return;
    }
    setBusy(true);
    setError('');
    try { await model.signIn(email, password); }
    catch (failure) { setError(failure.message); }
    finally { setBusy(false); }
  }

  return <KeyboardAvoidingView style={styles.loginPage} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
    <View pointerEvents="none" style={styles.waveArea}>
      <View style={styles.waveA} /><View style={styles.waveB} /><View style={styles.waveC} />
    </View>
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.loginContent}>
      <View style={styles.brandBlock}>
        <Brand boxed size={39} />
        <Text style={styles.loginTitle}>FieldOps</Text>
        <Text style={styles.loginSubtitle}>Field Service Management</Text>
      </View>
      <View style={styles.loginForm}>
        <Notice warning>{error || model.notice}</Notice>
        <Field label="Email" placeholder="Email" autoCapitalize="none" autoCorrect={false} autoComplete="username" icon="person-outline"
          value={email} onChangeText={setEmail} returnKeyType="next" />
        <Field label="Password" placeholder="Password" secureTextEntry={!visible} autoComplete="current-password" icon="lock-closed-outline"
          value={password} onChangeText={setPassword} onSubmitEditing={email && password && !busy ? signIn : undefined}
          tail={<Pressable accessibilityRole="button" accessibilityLabel={visible ? 'Hide password' : 'Show password'}
            onPress={() => setVisible(!visible)} hitSlop={8}><Icon name={visible ? 'eye-off-outline' : 'eye-outline'} color={colors.slate} size={19} /></Pressable>} />
        <Button title="Sign In" onPress={signIn} busy={busy} disabled={!email.trim() || !password} style={{ marginTop: 8 }} />
        <Button title="Create Account" kind="secondary" onPress={onSignUp} />
        <Pressable accessibilityRole="button" onPress={onSettings}>
          <Text style={[styles.loginLink, { color: colors.slate, fontWeight: '650' }]}>Server settings</Text>
        </Pressable>
      </View>
    </ScrollView>
  </KeyboardAvoidingView>;
}

export function SignUp({ model, back }) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit() {
    if (password !== confirmation) {
      setError('The passwords do not match.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await model.signUp(fullName, email, password);
    } catch (failure) {
      setError(failure.status === 409 ? 'An account already exists for this email. Sign in instead.' : failure.message);
    } finally {
      setBusy(false);
    }
  }

  return <>
    <Header title="Create Account" back={back} />
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <PageScroll>
        <View style={[ui.row, { marginBottom: 8 }]}>
          <Brand boxed size={22} />
          <View style={{ flex: 1 }}>
            <Text style={ui.heading}>Join FieldOps</Text>
            <Text style={ui.small}>Create a technician account.</Text>
          </View>
        </View>
        <Field label="Full Name" icon="person-outline" value={fullName} onChangeText={setFullName}
          autoComplete="name" maxLength={255} />
        <Field label="Email" icon="mail-outline" value={email} onChangeText={setEmail}
          keyboardType="email-address" autoComplete="email" autoCapitalize="none" autoCorrect={false} maxLength={255} />
        <Field label="Password" icon="lock-closed-outline" value={password} onChangeText={setPassword}
          secureTextEntry autoComplete="new-password" />
        <Field label="Confirm Password" icon="lock-closed-outline" value={confirmation} onChangeText={setConfirmation}
          secureTextEntry autoComplete="new-password" />
        <Notice warning>{error}</Notice>
        <Button title="Create Account" onPress={submit} busy={busy}
          disabled={!fullName.trim() || !email.trim() || !password || !confirmation} />
        <Pressable accessibilityRole="button" onPress={back}>
          <Text style={styles.loginLink}>Already have an account? Sign In</Text>
        </Pressable>
      </PageScroll>
    </KeyboardAvoidingView>
  </>;
}

export function Settings({ model, back, onSaved = back }) {
  const [address, setAddress] = useState(model.server);
  const [error, setError] = useState('');
  return <>
    <Header title="Server Settings" back={back} />
    <PageScroll>
      <Field label="FieldOps API" icon="server-outline" placeholder="http://192.168.1.100:8080"
        autoCapitalize="none" autoCorrect={false} keyboardType="url" value={address} onChangeText={setAddress} />
      <Text style={ui.small}>On a phone, use your computer’s Wi-Fi IP address and the backend port.</Text>
      <Notice warning>{error}</Notice>
      <Button title="Save Server" disabled={!address.trim()} onPress={async () => {
        try { await model.saveServer(address); onSaved(); } catch (failure) { setError(failure.message); }
      }} />
    </PageScroll>
  </>;
}

export function NavigationTabs({ tab, supervisor, onTab }) {
  return <View accessibilityRole="tablist" style={styles.tabBar}>
    {tabsFor(supervisor).map(([key, label, icon]) => {
      const active = key === tab;
      return <Pressable key={key} accessibilityRole="tab" accessibilityState={{ selected: active }}
        onPress={() => onTab(key)} style={styles.tab}>
        <Icon name={active ? icon : icon + '-outline'} color={active ? colors.blue : '#697890'} size={23} />
        <Text style={[styles.tabLabel, active && { color: colors.blueDark }]}>{label}</Text>
      </Pressable>;
    })}
  </View>;
}

export function Home({ model, supervisor, open, onProfile, onMissions }) {
  const { dashboard, missions } = model.feed;
  const status = dashboard?.missionsByStatus;
  const finished = (status?.COMPLETED || 0) + (status?.VALIDATED || 0);
  const rate = dashboard?.totalMissions ? Math.round(finished * 100 / dashboard.totalMissions) : 0;
  const now = new Date();
  const today = missions.filter((mission) =>
    mission.scheduledDate && new Date(mission.scheduledDate).toDateString() === now.toDateString());
  const next = dashboard?.upcomingMissions?.[0];
  const greeting = now.getHours() < 12 ? 'Good morning' : now.getHours() < 18 ? 'Good afternoon' : 'Good evening';
  const firstName = model.session.profile.fullName.split(' ')[0];

  return <>
    <Banner profile={model.session.profile} onProfile={onProfile} onActivity={() => open('sync')} supervisor={supervisor} />
    {supervisor && <View style={[styles.dashboardTitle, model.session.profile.role === 'SUPERVISOR' && styles.supervisorTitle]}>
      <Text accessibilityRole="header" style={[ui.title, model.session.profile.role === 'SUPERVISOR' && { color: '#fff' }]}>
        {model.session.profile.role === 'ADMIN' ? 'Admin Dashboard' : 'Supervisor Dashboard'}
      </Text>
    </View>}
    <PageScroll refresh={model.refresh} refreshing={model.refreshing}>
      {!supervisor && <Text style={ui.heading}>{greeting}, {firstName}</Text>}
      <Notice>{!model.online ? 'Offline. Saved work will sync when you reconnect.' : model.notice}</Notice>
      <View style={styles.hero}>
        <View pointerEvents="none" style={styles.heroAccent} />
        <View style={styles.heroText}>
          <Icon name="clipboard-outline" size={31} color="#fff" />
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={styles.heroLabel}>{supervisor ? 'Total Missions' : 'Today’s Missions'}</Text>
            <Text style={styles.heroNumber}>{dashboard ? supervisor ? dashboard.totalMissions : today.length : '–'}</Text>
          </View>
        </View>
        {supervisor ? <View style={styles.bars}>
          {[23, 38, 55].map((height, index) => <View key={height} style={{ width: 13, height, borderRadius: 3,
            backgroundColor: ['#6d97ff', '#a9c6ff', '#e7f1ff'][index] }} />)}
        </View> : <Ring value={rate} color="#f7c63d" track="#5d8bff" textColor="#fff" size={77} />}
      </View>
      <View style={ui.row}>
        <Metric label="In Progress" value={status?.IN_PROGRESS} kind="orange" icon="time-outline" />
        <Metric label="Completed" value={dashboard ? finished : null} kind="green" icon="checkmark-circle-outline" />
      </View>
      {supervisor ? <View style={ui.stack}>
        {model.session.profile.role === 'ADMIN'
          ? <Button icon="add" title="Create Mission" onPress={() => open('create')} />
          : <QuickLink icon="add" title="Create Mission" onPress={() => open('create')} />}
        <QuickLink icon="document-text-outline" title="Reports to Review" detail={dashboard ? status.COMPLETED + ' pending' : null}
          onPress={() => open('reviewQueue')} />
        <QuickLink icon="stats-chart-outline" title="Statistics" onPress={() => open('stats')} />
      </View> : <Pressable accessibilityRole="button" onPress={() => next ? open('detail', { id: next.id }) : onMissions()}
        style={[ui.card, styles.nextCard]}>
        <Text style={ui.label}>Next Mission</Text>
        {next ? <View style={ui.between}>
          <View style={styles.nextIcon}><Icon name="clipboard-outline" size={25} /></View>
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={ui.label}>{orderCode(next.id)}</Text>
            <Text style={[ui.copy, { color: colors.green, fontWeight: '750' }]}>{next.title}</Text>
            <Text style={ui.small}>{dateLabel(next.scheduledDate)}</Text>
          </View>
          <Icon name="navigate-outline" size={18} />
        </View> : <Text style={ui.small}>No upcoming missions</Text>}
      </Pressable>}
    </PageScroll>
  </>;
}

export function QuickLink({ icon, title, detail, color = colors.blue, onPress }) {
  return <Pressable accessibilityRole="button" onPress={onPress} style={[ui.between, styles.quickLink]}>
    <View style={[styles.quickIcon, { backgroundColor: color === colors.orange ? '#ffe8c8' : '#e4edff' }]}>
      <Icon name={icon} color={color} size={20} />
    </View>
    <View style={{ flex: 1, gap: 3 }}>
      <Text style={ui.label}>{title}</Text>
      {detail && <Text style={[ui.small, { color: colors.orange }]}>{detail}</Text>}
    </View>
    <Icon name="chevron-forward" size={16} />
  </Pressable>;
}

const filters = [
  ['all', 'All'], ['created', 'Unassigned'], ['assigned', 'Assigned'], ['active', 'In Progress'], ['complete', 'Completed'],
];
const matchesFilter = (mission, filter) => ({
  all: true, created: mission.status === 'CREATED', assigned: mission.status === 'ASSIGNED',
  active: ['ACCEPTED', 'IN_PROGRESS'].includes(mission.status),
  complete: ['COMPLETED', 'VALIDATED'].includes(mission.status),
})[filter];

export function Missions({ model, supervisor, open }) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const needle = search.trim().toLowerCase();
  const rows = model.feed.missions.filter((mission) => matchesFilter(mission, filter)
    && [mission.title, mission.description, orderCode(mission.id)].some((item) => item?.toLowerCase().includes(needle)));
  return <View style={{ flex: 1 }}>
    {supervisor ? <Header title={model.session.profile.role === "ADMIN" ? "Missions" : "Track Missions"} large /> : null}
    <View style={[styles.listHeader, !supervisor && styles.blueHeader]}>
      {!supervisor && <View style={ui.between}>
        <Text style={[ui.title, { color: '#fff' }]}>Work Orders</Text>
        <View style={ui.row}>
          <IconButton icon="map-outline" label="Mission map" color="#fff" style={styles.blueButton} onPress={() => open('mapScreen')} />
          <IconButton icon="sync-outline" label="Sync reports" color="#fff" style={styles.blueButton} onPress={() => open('sync')} />
        </View>
      </View>}
      <Field accessibilityLabel="Search missions" placeholder="Search orders, titles, descriptions…" value={search}
        onChangeText={setSearch} icon="search" light={!supervisor} style={supervisor && { backgroundColor: '#edf1f9' }} />
    </View>
    <View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
        {filters.map(([key, label]) => <Filter key={key} label={label} active={filter === key} onPress={() => setFilter(key)} />)}
      </ScrollView>
    </View>
    <PageScroll refresh={model.refresh} refreshing={model.refreshing} style={styles.listBody}>
      <Text style={ui.small}>{rows.length} {rows.length === 1 ? 'order' : 'orders'}</Text>
      {!rows.length && !model.refreshing && <State title="No missions found" body={search ? 'Try a different search.' : 'Missions in this status will appear here.'} />}
      {rows.map((mission) => <MissionCard key={mission.id} mission={mission}
        assignee={supervisor ? model.feed.users.find((user) => user.id === mission.assignedUserId)?.fullName : null}
        onPress={() => open('detail', { id: mission.id })} />)}
    </PageScroll>
    {supervisor && <Pressable accessibilityRole="button" accessibilityLabel="Create mission" onPress={() => open('create')}
      style={styles.fab}><Icon name="add" size={29} color="#fff" /></Pressable>}
  </View>;
}

export function Stats({ model, back }) {
  const dashboard = model.feed.dashboard;
  const complete = (dashboard?.missionsByStatus.COMPLETED || 0) + (dashboard?.missionsByStatus.VALIDATED || 0);
  const progressing = dashboard?.missionsByStatus.IN_PROGRESS;
  const rate = dashboard?.totalMissions ? Math.round(complete * 100 / dashboard.totalMissions) : 0;
  return <>
    <Header title="Statistics" back={back} large />
    <PageScroll refresh={model.refresh} refreshing={model.refreshing}>
      <View style={[ui.row, styles.quickLink]}><Icon name="layers-outline" size={18} /><Text style={ui.label}>All visible missions</Text></View>
      <View style={ui.row}><Metric label="Total" value={dashboard?.totalMissions} />
        <Metric label="Completed" value={dashboard ? complete : null} kind="green" icon="checkmark-circle-outline" /></View>
      <View style={ui.row}><Metric label="In Progress" value={progressing} kind="orange" icon="time-outline" />
        <Metric label="Overdue" value={dashboard?.overdueMissions} kind="red" icon="alert-circle-outline" /></View>
      <View style={[ui.card, ui.stack]}>
        <Text style={ui.heading}>Completion Rate</Text>
        <View style={styles.chart}>
          <Ring size={122} value={rate} />
          <View style={ui.stack}>
            <Text style={ui.small}>●  Completed ({complete})</Text>
            <Text style={[ui.small, { color: colors.orange }]}>●  In Progress ({progressing ?? 0})</Text>
            <Text style={[ui.small, { color: colors.red }]}>●  Overdue ({dashboard?.overdueMissions ?? 0})</Text>
          </View>
        </View>
      </View>
    </PageScroll>
  </>;
}

export function Profile({ model, open }) {
  const profile = model.session.profile;
  return <>
    <Header title="Profile" large />
    <PageScroll>
      <View style={[ui.card, ui.row]}>
        <Avatar name={profile.fullName} size={60} />
        <View style={ui.stack}>
          <Text style={ui.heading}>{profile.fullName}</Text>
          <Text style={ui.small}>{profile.role.charAt(0) + profile.role.slice(1).toLowerCase()}</Text>
        </View>
      </View>
      <QuickLink icon="sync-outline" title="Sync & Activity" detail={model.pending.length ? model.pending.length + ' saved for sync' : null}
        onPress={() => open('sync')} />
      <QuickLink icon="stats-chart-outline" title="Statistics" onPress={() => open('stats')} />
      <View style={[ui.card, ui.stack]}><Text style={ui.label}>Connected Server</Text><Text selectable style={ui.small}>{model.session.server}</Text></View>
      <Button title="Sign Out" kind="secondary" icon="log-out-outline" onPress={model.signOut} />
    </PageScroll>
  </>;
}

export function SyncScreen({ model, back }) {
  return <>
    <Header title="Sync & Activity" back={back} tone={model.session.profile.role === "TECHNICIAN" ? "blue" : undefined} />
    <PageScroll>
      {!model.online && <Notice>You’re offline. Reports and photos will stay on this device.</Notice>}
      {!model.pending.length && <State icon="cloud-done-outline" title="You’re all caught up" body="There are no reports waiting to sync." />}
      {model.pending.map(({ report, photos, error }) => <View key={report.clientRequestId} style={[ui.card, ui.stack]}>
        <Text style={ui.heading}>{orderCode(report.missionId)}</Text>
        <Text style={ui.copy} numberOfLines={3}>{report.description}</Text>
        {!!photos.length && <ScrollView horizontal contentContainerStyle={ui.row}>
          {photos.map((photo) => <Image key={photo.id} source={{ uri: photo.uri }} style={styles.syncPhoto} />)}
        </ScrollView>}
        <Text style={ui.small}>{photos.length} {photos.length === 1 ? 'photo' : 'photos'} · {dateLabel(report.createdAt)}</Text>
        {error ? <Notice warning>{error}</Notice> : <Text style={[ui.small, { color: colors.blue }]}>Waiting to sync</Text>}
      </View>)}
      {!!model.pending.length && <Button title="Sync Now" icon="sync-outline" busy={model.syncing} disabled={!model.online} onPress={model.retryPending} />}
    </PageScroll>
  </>;
}

export function Loading() {
  return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
    <ActivityIndicator size="large" color={colors.blue} />
  </View>;
}

const styles = StyleSheet.create({
  loginPage: { flex: 1, backgroundColor: '#fbfcfe' },
  loginContent: { flexGrow: 1, paddingHorizontal: 23, paddingTop: 56, paddingBottom: 96 },
  brandBlock: { alignItems: 'center', gap: 10, marginBottom: 82, marginTop: 2 },
  loginTitle: { marginTop: 5, fontSize: 42, fontWeight: '900', letterSpacing: -1.8, color: colors.navy },
  loginSubtitle: { fontSize: 15, color: colors.navy, fontWeight: '600' },
  loginForm: { gap: 14 },
  loginLink: { textAlign: 'center', color: colors.blueDark, fontSize: 13, fontWeight: '800', padding: 6 },
  waveArea: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 135, overflow: 'hidden' },
  waveA: { position: 'absolute', bottom: -65, left: '-26%', width: '104%', height: 170, borderRadius: 105,
    transform: [{ rotate: '12deg' }], backgroundColor: '#e7efff' },
  waveB: { position: 'absolute', bottom: -80, right: '-23%', width: '117%', height: 176, borderRadius: 100,
    transform: [{ rotate: '-15deg' }], backgroundColor: '#cbdcff' },
  waveC: { position: 'absolute', bottom: -98, left: '-25%', width: '146%', height: 165, borderRadius: 100,
    transform: [{ rotate: '-6deg' }], backgroundColor: '#dce8ff' },
  tabBar: { minHeight: 65, borderTopWidth: 1, borderTopColor: colors.line, backgroundColor: colors.surface,
    flexDirection: 'row', alignItems: 'stretch', paddingHorizontal: 8 },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 4, minHeight: 57 },
  tabLabel: { color: '#63718a', fontWeight: '750', fontSize: 11 },
  dashboardTitle: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 14, backgroundColor: colors.surface },
  supervisorTitle: { backgroundColor: colors.navy },
  nextIcon: { width: 46, height: 46, borderRadius: 12, backgroundColor: '#e4edff',
    alignItems: 'center', justifyContent: 'center' },
  syncPhoto: { width: 66, height: 58, borderRadius: 9, backgroundColor: colors.pale },
  hero: { backgroundColor: colors.blue, borderRadius: 17, padding: 18, minHeight: 122, flexDirection: 'row',
    alignItems: 'center', justifyContent: 'space-between', overflow: 'hidden' },
  heroAccent: { position: 'absolute', width: 250, height: 210, right: -35, top: -41, borderRadius: 92,
    transform: [{ rotate: '-28deg' }], backgroundColor: '#3775f743' },
  heroText: { flex: 1, flexDirection: "row", alignItems: "center", gap: 12 },
  heroLabel: { fontSize: 15, color: '#fff', fontWeight: '750' },
  heroNumber: { fontSize: 44, color: '#fff', fontWeight: '850', letterSpacing: -2 },
  bars: { flexDirection: 'row', alignItems: 'flex-end', gap: 6 },
  nextCard: { backgroundColor: colors.pale, gap: 13, padding: 18, minHeight: 153 },
  quickLink: { borderRadius: 15, minHeight: 68, padding: 10, paddingRight: 14, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line },
  quickIcon: { height: 36, width: 36, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  listHeader: { padding: 15, paddingHorizontal: 20, gap: 10 },
  blueHeader: { backgroundColor: colors.blue },
  blueButton: { backgroundColor: '#ffffff26', width: 35, height: 35, borderRadius: 11 },
  filters: { gap: 6, paddingHorizontal: 20, paddingVertical: 8, alignItems: 'center' },
  listBody: { paddingTop: 7, paddingBottom: 75, gap: 11 },
  fab: { position: 'absolute', bottom: 14, right: 17, backgroundColor: '#fa812c', width: 54,
    height: 54, borderRadius: 27, alignItems: 'center', justifyContent: 'center', elevation: 4 },
  chart: { alignItems: 'center', flexDirection: 'row', gap: 19, paddingVertical: 8 },
});
