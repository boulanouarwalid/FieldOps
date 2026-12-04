import React, { useEffect, useRef, useState } from 'react';
import { Alert, Image, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import * as Crypto from 'expo-crypto';
import MapPreview from '../MapPreview';
import { discardPhoto, keepPhoto } from '../attachments';
import { colors, coordinatesOf, dateLabel, orderCode, priorities, statuses } from '../theme';
import { Avatar, Button, Chip, Field, Filter, Header, Icon, IconButton, MissionCard, Notice, State, ui } from '../ui';
import { Loading, PageScroll, QuickLink } from './MainScreens';

const nextStatus = { ASSIGNED: 'ACCEPTED', ACCEPTED: 'IN_PROGRESS' };
const statusAction = { ACCEPTED: 'Accept Mission', IN_PROGRESS: 'Start Intervention' };

function useAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function run(action) {
    setBusy(true);
    setError('');
    try { await action(); }
    catch (failure) { setError(failure.message); }
    finally { setBusy(false); }
  }
  return { busy, error, run, setError };
}

function useRemote(model, path) {
  const [result, setResult] = useState({ status: 'loading' });
  const perform = useRef(model.perform);
  perform.current = model.perform;
  useEffect(() => {
    let live = true;
    if (!path) return;
    perform.current(path).then(
      (data) => { if (live) setResult({ status: 'ready', data }); },
      (error) => { if (live) setResult({ status: 'error', error: error.message }); },
    );
    return () => { live = false; };
  }, [path]);
  return result;
}

export function MissionDetails({ model, mission, supervisor, open, back }) {
  const action = useAction();
  if (!mission) return <>
    <Header title="Mission Details" back={back} tone={!supervisor ? "blue" : undefined} />
    <State title="Mission unavailable" body="Pull to refresh on the mission list and try again." />
  </>;
  const coordinates = coordinatesOf(mission);
  const assignee = model.feed.users.find((user) => user.id === mission.assignedUserId);
  const next = nextStatus[mission.status];
  const reportAvailable = ['COMPLETED', 'VALIDATED'].includes(mission.status);
  const reportPending = model.pending.some(({ report }) => report.missionId === mission.id);

  return <>
    <Header title="Mission Details" back={back} tone={!supervisor ? "blue" : undefined} />
    <PageScroll>
      <View style={styles.tags}>
        <Text style={styles.code}>{orderCode(mission.id)}</Text>
        <Chip value={mission.status} />
        <Chip value={mission.priority} group="priority" />
      </View>
      <Text style={ui.title}>{mission.title}</Text>
      {coordinates && <View style={ui.row}>
        <Icon name="location" size={17} /><Text style={ui.small}>{coordinates.latitude.toFixed(5)}, {coordinates.longitude.toFixed(5)}</Text>
      </View>}
      <View style={ui.row}><Icon name="calendar-outline" color={colors.slate} size={16} />
        <Text style={ui.small}>{dateLabel(mission.scheduledDate)}</Text>
      </View>
      {assignee && <View style={ui.row}><Avatar name={assignee.fullName} size={23} /><Text style={ui.small}>{assignee.fullName}</Text></View>}
      {coordinates && <View style={ui.row}>
        <ToolTile icon="navigate-outline" label="Navigate" onPress={() => open('navigation', { id: mission.id })} />
        <ToolTile icon="map-outline" label="Map" onPress={() => open('mapScreen', { id: mission.id })} />
      </View>}
      <View style={ui.section}><Text style={ui.heading}>Description</Text>
        <Text style={ui.copy}>{mission.description || 'No description provided.'}</Text>
      </View>
      <View style={ui.section}><Text style={ui.heading}>Status</Text>
        <View style={[ui.card, ui.between]}><Chip value={mission.status} />
          <Text style={ui.small}>{next && !supervisor ? 'Next: ' + statuses[next][0] : statuses[mission.status]?.[0]}</Text>
        </View>
      </View>
      {supervisor && ['CREATED', 'ASSIGNED'].includes(mission.status) &&
        <QuickLink icon="people-outline" title="Assign Technician" onPress={() => open('assign', { id: mission.id })} />}
      {reportAvailable && <QuickLink icon="document-text-outline" title="View Report"
        onPress={() => open('reports', { id: mission.id })} />}
      {reportPending && <Notice>Report saved on this device. Open Sync & Activity to check its progress.</Notice>}
      <Notice warning>{action.error}</Notice>
    </PageScroll>
    {!supervisor && next && <View style={ui.footer}>
      <Button title={statusAction[next]} disabled={!model.online} busy={action.busy} onPress={() => action.run(() =>
        model.mutate('/api/missions/' + mission.id + '/transitions', 'POST', { status: next }))} />
    </View>}
    {!supervisor && mission.status === 'IN_PROGRESS' && !reportPending && <View style={ui.footer}>
      <Button title="Create Report" onPress={() => open('writeReport', { id: mission.id })} />
    </View>}
  </>;
}

function ToolTile({ icon, label, onPress }) {
  return <Pressable accessibilityRole="button" onPress={onPress} style={styles.toolTile}>
    <Icon name={icon} size={23} /><Text style={ui.label}>{label}</Text>
  </Pressable>;
}

async function currentCoordinates() {
  let permission = await Location.getForegroundPermissionsAsync();
  if (!permission.granted && permission.canAskAgain) {
    permission = await Location.requestForegroundPermissionsAsync();
  }
  if (!permission.granted) {
    throw new Error(permission.canAskAgain
      ? 'Location access was denied. You can continue without GPS.'
      : 'Location is blocked. Enable location for FieldOps in device settings or continue without GPS.');
  }
  if (!(await Location.hasServicesEnabledAsync())) {
    throw new Error('Turn on location services to use GPS.');
  }
  const { coords } = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
  return { latitude: coords.latitude, longitude: coords.longitude };
}

function mapsUrl(item) {
  return 'https://www.google.com/maps/dir/?api=1&destination=' + item.latitude + ',' + item.longitude;
}

export function MissionsMap({ model, mission, open, back, navigation }) {
  const [center, setCenter] = useState(null);
  const action = useAction();
  const item = coordinatesOf(mission);
  const pins = item ? [{ ...item, id: mission.id, title: mission.title }]
    : model.feed.missions.flatMap((m) => {
      const pin = coordinatesOf(m);
      return pin ? [{ ...pin, id: m.id, title: m.title }] : [];
    });
  return <>
    <Header title={navigation ? 'Navigation' : 'Mission Map'} back={back} large={!back} tone={navigation ? "blue" : undefined}
      action={<IconButton icon="locate-outline" label="Use My Location"
        onPress={() => { if (!action.busy) action.run(async () => setCenter(await currentCoordinates())); }} />} />
    {action.error && <View style={ui.footer}><Notice warning>{action.error}</Notice></View>}
    <View style={styles.mapBody}><MapPreview items={pins} center={center} fill
      onOpen={navigation ? undefined : (id) => open('detail', { id })} /></View>
    {mission && <View style={[ui.footer, ui.section]}>
      <Text style={ui.heading}>{orderCode(mission.id)} – {mission.title}</Text>
      {item ? <Text style={ui.small}>{item.latitude.toFixed(5)}, {item.longitude.toFixed(5)}</Text> : <Text style={ui.small}>No location set</Text>}
      <Button title="Start Navigation" icon="navigate-outline" disabled={!item}
        onPress={() => Linking.openURL(mapsUrl(item)).catch(() => Alert.alert('Could not open directions'))} />
    </View>}
    {!pins.length && !mission && <View style={ui.footer}><Text style={ui.small}>Your missions have no saved locations yet.</Text></View>}
  </>;
}

export function CreateMission({ model, back, open }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('MEDIUM');
  const [location, setLocation] = useState(null);
  const [showMap, setShowMap] = useState(false);
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
  const [scheduled, setScheduled] = useState('');
  const action = useAction();

  function submit() {
    return action.run(async () => {
      if (scheduled.trim() && !Number.isFinite(Date.parse(scheduled))) {
        throw new Error('Enter a date such as 2026-12-06T14:00:00 or leave it blank.');
      }
      const mission = await model.mutate('/api/missions', 'POST', {
        title: title.trim(), description: description.trim() || null, priority, ...location,
        scheduledDate: scheduled.trim() ? new Date(scheduled).toISOString() : null,
      });
      back();
      open('detail', { id: mission.id });
    });
  }

  return <>
    <Header title="Create Mission" back={back} />
    <PageScroll>
      <Field label="Title" placeholder="Equipment inspection" value={title} onChangeText={setTitle} maxLength={255} />
      <Field label="Description" placeholder="Describe the intervention" value={description} onChangeText={setDescription} multiline />
      <View style={ui.section}>
        <Text style={ui.label}>Priority</Text>
        <View style={styles.tags}>{Object.keys(priorities).map((key) =>
          <Filter key={key} label={priorities[key][0]} active={priority === key} onPress={() => setPriority(key)} />)}</View>
      </View>
      <Field label="Scheduled Date" placeholder="Optional · YYYY-MM-DDTHH:mm" value={scheduled} onChangeText={setScheduled} />
      <View style={ui.section}>
        <Text style={ui.label}>Location</Text>
        <QuickLink icon="location-outline" title={location ? location.latitude.toFixed(4) + ', ' + location.longitude.toFixed(4) : 'Select on map'}
          onPress={() => setShowMap(!showMap)} />
        {showMap && <>
          <MapPreview selected={location} onSelect={(pin) => { setLocation(pin); setLatitude(String(pin.latitude)); setLongitude(String(pin.longitude)); }} />
          <Button title="Use My Location" icon="locate-outline" kind="secondary" busy={action.busy}
            onPress={() => action.run(async () => {
              const position = await currentCoordinates();
              setLocation(position);
              setLatitude(String(position.latitude));
              setLongitude(String(position.longitude));
              setShowMap(false);
            })} />
          <Field label="Latitude" keyboardType="numbers-and-punctuation" value={latitude} onChangeText={setLatitude} placeholder="36.1532" />
          <Field label="Longitude" keyboardType="numbers-and-punctuation" value={longitude} onChangeText={setLongitude} placeholder="-95.9921" />
          <Button title="Use Coordinates" kind="secondary" onPress={() => action.run(async () => {
            const lat = Number(latitude), lon = Number(longitude);
            if (!latitude.trim() || !longitude.trim() || !Number.isFinite(lat) || !Number.isFinite(lon)
                || Math.abs(lat) > 90 || Math.abs(lon) > 180) throw new Error('Enter valid latitude and longitude.');
            setLocation({ latitude: lat, longitude: lon });
            setShowMap(false);
          })} />
        </>}
      </View>
      <Notice warning>{action.error}</Notice>
    </PageScroll>
    <View style={ui.footer}><Button title="Create Mission" disabled={!model.online || !title.trim()} busy={action.busy} onPress={submit} /></View>
  </>;
}

function isBusy(technician, missions) {
  return missions.some((mission) => mission.assignedUserId === technician.id && mission.status === 'IN_PROGRESS');
}

function TechnicianRow({ technician, model, selected, selectable, onPress }) {
  const busy = isBusy(technician, model.feed.missions);
  return <Pressable accessibilityRole={selectable ? 'radio' : 'button'}
    accessibilityState={selectable ? { checked: selected } : undefined} onPress={onPress}
    style={[ui.between, styles.personRow, selected && { backgroundColor: '#eaf0ff' }]}>
    {selectable && <Icon name={selected ? 'radio-button-on' : 'ellipse-outline'} color={selected ? colors.blue : colors.slate} size={19} />}
    <Avatar name={technician.fullName} size={37} />
    <View style={{ flex: 1, gap: 3 }}>
      <Text style={ui.label}>{technician.fullName}</Text>
      <Text style={{ color: busy ? colors.orange : colors.green, fontSize: 12, fontWeight: '750' }}>{busy ? 'In Progress' : 'Available'}</Text>
    </View>
    {!selectable && <Icon name="chevron-forward" color={colors.slate} size={18} />}
  </Pressable>;
}

export function Team({ model, open }) {
  const technicians = model.feed.users.filter((user) => user.role === 'TECHNICIAN');
  return <>
    <Header title={model.session.profile.role === "ADMIN" ? "Team Directory" : "Team"} large />
    <PageScroll refresh={model.refresh} refreshing={model.refreshing}>
      <Text style={ui.heading}>Technicians ({technicians.length})</Text>
      {technicians.map((technician) => <TechnicianRow key={technician.id} technician={technician} model={model}
        onPress={() => open('technician', { id: technician.id })} />)}
      {!technicians.length && !model.refreshing && <State icon="people-outline" title="No technicians yet" body="Add a technician to assign work." />}
    </PageScroll>
    <View style={ui.footer}><Button title="Add Technician" icon="add"
      kind={model.session.profile.role === 'ADMIN' ? 'primary' : 'secondary'} onPress={() => open('addTechnician')} /></View>
  </>;
}

export function Technician({ model, id, open, back }) {
  const person = model.feed.users.find((user) => user.id === id);
  const missions = model.feed.missions.filter((mission) => mission.assignedUserId === id);
  return <>
    <Header title="Technician Details" back={back} />
    <PageScroll>
      {person && <View style={[ui.card, ui.row]}>
        <Avatar name={person.fullName} size={50} />
        <View><Text style={ui.heading}>{person.fullName}</Text><Text style={ui.small}>Technician</Text></View>
      </View>}
      <Text style={ui.heading}>Assigned Missions ({missions.length})</Text>
      {missions.map((mission) => <MissionCard key={mission.id} mission={mission} onPress={() => open('detail', { id: mission.id })} />)}
      {!missions.length && <State title="No assigned missions" />}
    </PageScroll>
  </>;
}

export function AddTechnician({ model, back }) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const action = useAction();
  return <>
    <Header title="Add Technician" back={back} />
    <PageScroll>
      <Field label="Full Name" value={fullName} onChangeText={setFullName} />
      <Field label="Email" autoCapitalize="none" autoCorrect={false} keyboardType="email-address" value={email} onChangeText={setEmail} />
      <Field label="Initial Password" secureTextEntry value={password} onChangeText={setPassword} />
      <Notice warning>{action.error}</Notice>
    </PageScroll>
    <View style={ui.footer}><Button title="Add Technician" busy={action.busy}
      disabled={!fullName.trim() || !email.trim() || !password || !model.online}
      onPress={() => action.run(async () => {
        await model.mutate('/api/auth/signup', 'POST', { fullName: fullName.trim(), email: email.trim(), password });
        back();
      })} /></View>
  </>;
}

export function AssignTechnician({ model, mission, back }) {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(mission?.assignedUserId || null);
  const action = useAction();
  const technicians = model.feed.users.filter((user) => user.role === 'TECHNICIAN'
    && user.fullName.toLowerCase().includes(query.trim().toLowerCase()));
  return <>
    <Header title="Assign Technician" back={back} />
    <PageScroll>
      {mission ? <MissionSummary id={mission.id} title={mission.title} item={mission} />
        : <Text style={ui.heading}>Mission unavailable</Text>}
      <Field placeholder="Search technician…" icon="search-outline" value={query} onChangeText={setQuery} />
      {technicians.map((technician) => <TechnicianRow key={technician.id} technician={technician} model={model}
        selectable selected={selected === technician.id} onPress={() => setSelected(technician.id)} />)}
      {!technicians.length && <State icon="people-outline" title="No technicians found" />}
      <Notice warning>{action.error}</Notice>
    </PageScroll>
    <View style={ui.footer}><Button title="Assign" busy={action.busy}
      disabled={!mission || !selected || !model.online} onPress={() => action.run(async () => {
        await model.mutate('/api/missions/' + mission.id + '/assignment', 'PUT', { technicianId: selected });
        back();
      })} /></View>
  </>;
}

export function WriteReport({ model, mission, back, exit, open, draft, setDraft }) {
  const action = useAction();
  return <>
    <Header title="Create Report" back={exit} tone="blue" />
    <PageScroll>
      <Text style={ui.label}>{mission ? 'Mission · ' + orderCode(mission.id) : 'Mission unavailable'}</Text>
      <Field label="Intervention Report" placeholder="Describe what was completed…" multiline
        value={draft.description} onChangeText={(description) => setDraft((current) => ({ ...current, description }))} />
      <View style={ui.section}>
        <Text style={ui.label}>Photos ({draft.photos.length})</Text>
        <View style={styles.tags}>
          {draft.photos.map((photo) => <View key={photo.id} style={styles.photoFrame}>
            <Image source={{ uri: photo.uri }} style={styles.photo} />
            <Pressable accessibilityRole="button" accessibilityLabel="Remove photo" onPress={() => {
              discardPhoto(photo);
              setDraft((current) => ({ ...current, photos: current.photos.filter((item) => item.id !== photo.id) }));
            }} style={styles.photoRemove}><Icon name="close" color="#fff" size={14} /></Pressable>
          </View>)}
          {draft.photos.length < 5 && <Pressable accessibilityRole="button" accessibilityLabel="Add photo" style={styles.photoAdd}
            onPress={() => open('capture')}><Icon name="add" size={28} /></Pressable>}
        </View>
      </View>
      <View style={ui.section}>
        <Text style={ui.label}>Location</Text>
        <QuickLink icon="location-outline"
          title={draft.coordinates ? draft.coordinates.latitude.toFixed(5) + ', ' + draft.coordinates.longitude.toFixed(5) : 'Use current location'}
          onPress={() => action.run(async () => {
            const coordinates = await currentCoordinates();
            setDraft((current) => ({ ...current, coordinates }));
          })} />
      </View>
      {!model.online && <Notice>The report will be saved locally and sent once you reconnect.</Notice>}
      <Notice warning>{action.error}</Notice>
    </PageScroll>
    <View style={ui.footer}><Button title={model.online ? 'Submit Report' : 'Save Report Offline'}
      disabled={!mission || !draft.description.trim()} busy={action.busy} onPress={() => action.run(async () => {
        await model.queueReport(mission.id, draft.description.trim(), draft.coordinates, draft.photos);
        setDraft({ description: '', photos: [], coordinates: null });
        back();
      })} /></View>
  </>;
}

export function Capture({ onPhoto, back }) {
  const view = useRef(null);
  const [permission, requestPermission] = useCameraPermissions();
  const prompted = useRef(false);
  const [permissionError, setPermissionError] = useState('');
  useEffect(() => {
    if (Platform.OS === 'web' || permission?.status !== 'undetermined' || prompted.current) return;
    prompted.current = true;
    requestPermission().catch(() => setPermissionError('Camera access could not be requested.'));
  }, [permission?.status, requestPermission]);
  const [ready, setReady] = useState(false);
  const [facing, setFacing] = useState('back');
  const action = useAction();
  const persist = async (asset) => { onPhoto(await keepPhoto(asset, Crypto.randomUUID())); back(); };
  const gallery = () => action.run(async () => {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
    if (!result.canceled) await persist(result.assets[0]);
  });
  return <>
    <Header title="Capture Photo" back={back} tone="dark" />
    <View style={styles.camera}>
      {permission?.granted ? <>
        <CameraView ref={view} style={StyleSheet.absoluteFill} facing={facing}
          onCameraReady={() => setReady(true)} onMountError={(event) => action.setError(event.message)} />
        <View pointerEvents="none" style={styles.focusFrame} />
      </> : <View style={styles.cameraPermission}>
        <Icon name="camera-outline" size={34} color="#fff" />
        <Text style={styles.cameraHelp}>Allow camera access to photograph completed work. You can also use Library.</Text>
        {permission?.canAskAgain === false && Platform.OS !== 'web'
          ? <Button title="Open Settings" onPress={() => action.run(() => Linking.openSettings())} />
          : <Button title="Allow Camera" busy={action.busy} onPress={() => action.run(async () => {
            setPermissionError('');
            const result = await requestPermission();
            if (!result.granted) setPermissionError('Camera access was denied. You can still use Library.');
          })} />}
      </View>}
      <Notice warning>{action.error || permissionError}</Notice>
    </View>
    <View style={styles.cameraControls}>
      <View style={[ui.row, { justifyContent: 'center' }]}>
        <Text style={styles.cameraLabel}>Photo</Text>
        <Pressable accessibilityRole="button" onPress={gallery}><Text style={[styles.cameraLabel, { color: '#ccd1dd' }]}>Library</Text></Pressable>
      </View>
      <View style={styles.shutterRow}>
        <IconButton icon="images-outline" label="Open photo library" onPress={gallery} />
        <Pressable accessibilityRole="button" accessibilityLabel="Take photo" disabled={!ready || action.busy}
          style={[styles.shutterOuter, { opacity: ready ? 1 : 0.45 }]}
          onPress={() => action.run(async () => {
            const photo = await view.current.takePictureAsync({ quality: 0.85 });
            if (photo) await persist(photo);
          })}><View style={styles.shutter} /></Pressable>
        <IconButton icon="camera-reverse-outline" label="Switch camera" onPress={() => setFacing(facing === 'back' ? 'front' : 'back')} />
      </View>
    </View>
  </>;
}

export function ReviewQueue({ model, open, back }) {
  const waiting = model.feed.missions.filter((mission) => mission.status === 'COMPLETED');
  return <>
    <Header title="Reports to Review" back={back} />
    <PageScroll refresh={model.refresh} refreshing={model.refreshing}>
      {waiting.map((mission) => <MissionCard key={mission.id} mission={mission}
        onPress={() => open('reports', { id: mission.id })} />)}
      {!waiting.length && <State icon="document-text-outline" title="No reports waiting for review" />}
    </PageScroll>
  </>;
}

export function MissionReports({ model, id, open, back }) {
  const reports = useRemote(model, '/api/reports?missionId=' + id);
  return <>
    <Header title="Mission Reports" back={back} />
    {reports.status === 'loading' ? <Loading /> : <PageScroll>
      {reports.status === 'error' ? <Notice warning>{reports.error}</Notice> : <>
        {reports.data.map((report) => <QuickLink key={report.id} icon="document-text-outline"
          title={report.description} detail={dateLabel(report.createdAt)}
          onPress={() => open('review', { reportId: report.id, id })} />)}
        {!reports.data.length && <State title="No reports submitted" />}
      </>}
    </PageScroll>}
  </>;
}

export function ReviewReport({ model, mission, reportId, back, supervisor }) {
  const report = useRemote(model, '/api/reports/' + reportId);
  const photos = useRemote(model, '/api/reports/' + reportId + '/photos');
  const action = useAction();
  const data = report.data;
  return <>
    <Header title={model.session.profile.role === "ADMIN" ? "Review & Validate" : "Report Details"} back={back} />
    {report.status === 'loading' ? <Loading /> : <PageScroll>
      {report.error ? <Notice warning>{report.error}</Notice> : <>
        <MissionSummary id={data.missionId} title={mission?.title} item={coordinatesOf(data) ? data : mission} />
        <View style={ui.section}><Text style={ui.small}>Reported by</Text>
          <View style={ui.row}><Avatar name={data.submittedBy || 'Technician'} size={27} />
            <Text style={ui.label}>{data.submittedBy || 'Technician'}</Text>
          </View><Text style={ui.small}>{dateLabel(data.createdAt)}</Text>
        </View>
        <View style={[ui.card, ui.section]}><Text style={ui.heading}>Technical Report</Text><Text style={ui.copy}>{data.description}</Text></View>
        <View style={ui.section}>
          <Text style={ui.heading}>Photos ({photos.data?.length || 0})</Text>
          {photos.error && <Notice warning>{photos.error}</Notice>}
          <ScrollView horizontal contentContainerStyle={styles.tags}>
            {photos.data?.map((photo) => <ReportPhoto key={photo.id}
              url={model.session.server + '/api/reports/' + reportId + '/photos/' + photo.id}
              token={model.session.token} />)}
          </ScrollView>
        </View>
      </>}
      <Notice warning>{action.error}</Notice>
    </PageScroll>}
    {supervisor && data && mission?.status === 'COMPLETED' && <View style={ui.footer}>
      <Button title="Validate" kind="success" icon="checkmark-outline" disabled={!model.online} busy={action.busy}
        onPress={() => action.run(async () => {
          await model.mutate('/api/missions/' + mission.id + '/transitions', 'POST', { status: 'VALIDATED' });
          back();
        })} />
    </View>}
  </>;
}

function ReportPhoto({ url, token }) {
  const [source, setSource] = useState(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    if (Platform.OS !== 'web') return undefined;
    const controller = new AbortController();
    let preview;
    fetch(url, { headers: { Authorization: 'Bearer ' + token }, signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error('Photo unavailable');
        return response.blob();
      })
      .then((blob) => {
        if (controller.signal.aborted) return;
        preview = URL.createObjectURL(blob);
        setSource({ uri: preview });
      })
      .catch(() => { if (!controller.signal.aborted) setError(true); });
    return () => {
      controller.abort();
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [url, token]);

  const image = Platform.OS === 'web' ? source : { uri: url, headers: { Authorization: 'Bearer ' + token } };
  return !image || error ? <View style={[styles.reviewPhoto, styles.photoState]}>
    <Icon name="image-outline" size={20} />
    {error && <Text style={ui.small}>Unavailable</Text>}
  </View> : <Image accessibilityLabel="Report photo" source={image} style={styles.reviewPhoto}
    onError={() => setError(true)} />;
}

function MissionSummary({ id, title, item }) {
  const location = coordinatesOf(item);
  return <View style={[ui.card, ui.row, styles.missionSummary]}>
    <Icon name="clipboard-outline" size={28} />
    <View style={{ flex: 1, gap: 4 }}>
      <Text style={ui.heading}>{orderCode(id)}</Text>
      {title && <Text style={ui.copy}>{title}</Text>}
      {location && <View style={ui.row}><Icon name="location-outline" size={14} />
        <Text style={ui.small}>{location.latitude.toFixed(4)}, {location.longitude.toFixed(4)}</Text>
      </View>}
    </View>
  </View>;
}

const styles = StyleSheet.create({
  missionSummary: { backgroundColor: '#eaf1ff', borderColor: '#dce8fd' },
  tags: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  code: { color: colors.orange, backgroundColor: colors.orangeBg, borderRadius: 8, paddingHorizontal: 7, paddingVertical: 4,
    fontSize: 12, fontWeight: '850' },
  toolTile: { flex: 1, minHeight: 83, gap: 7, alignItems: 'center', justifyContent: 'center', borderRadius: 16, backgroundColor: colors.pale },
  mapBody: { flex: 1, padding: 12 },
  personRow: { minHeight: 57, borderRadius: 14, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, padding: 10 },
  photoFrame: { width: 64, height: 64 },
  photo: { width: '100%', height: '100%', borderRadius: 11, backgroundColor: colors.pale },
  photoRemove: { position: 'absolute', top: -5, right: -5, backgroundColor: colors.navy, borderRadius: 10,
    height: 19, width: 19, alignItems: 'center', justifyContent: 'center' },
  photoAdd: { width: 64, height: 64, borderRadius: 11, backgroundColor: colors.pale, alignItems: 'center', justifyContent: 'center' },
  reviewPhoto: { width: 140, height: 118, borderRadius: 12, backgroundColor: colors.pale },
  photoState: { alignItems: "center", justifyContent: "center", gap: 5 },
  camera: { flex: 1, overflow: 'hidden', backgroundColor: '#222631', justifyContent: 'flex-end', padding: 13 },
  cameraHelp: { color: "#fff", textAlign: "center", fontSize: 15, maxWidth: 250 },
  cameraPermission: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 15 },
  focusFrame: { position: 'absolute', top: '13%', left: '10%', right: '10%', bottom: '13%',
    borderRadius: 16, borderColor: '#ffffffb8', borderWidth: 1.5 },
  cameraControls: { backgroundColor: '#16181c', paddingHorizontal: 25, gap: 13, paddingTop: 14, paddingBottom: 24 },
  shutterRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  shutterOuter: { borderColor: '#fff', borderWidth: 2, borderRadius: 40, width: 73, height: 73,
    alignItems: 'center', justifyContent: 'center' },
  shutter: { backgroundColor: '#fff', width: 60, height: 60, borderRadius: 31 },
  cameraLabel: { color: '#fff', fontWeight: '750', padding: 5 },
});
