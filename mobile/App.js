import React, { useCallback, useEffect, useState } from 'react';
import { BackHandler, Platform, StyleSheet, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { colors } from './src/theme';
import { useFieldOps } from './src/useFieldOps';
import { discardPhoto } from './src/attachments';
import {
  Home, Loading, Login, Missions, NavigationTabs, Profile, Settings, SignUp, Stats, SyncScreen,
} from './src/screens/MainScreens';
import {
  AddTechnician, AssignTechnician, Capture, CreateMission, MissionDetails, MissionReports,
  MissionsMap, ReviewQueue, ReviewReport, Team, Technician, WriteReport,
} from './src/screens/WorkflowScreens';

const newDraft = () => ({ description: '', coordinates: null, photos: [] });

function FieldOps() {
  const model = useFieldOps();
  const identity = model.session?.server + ':' + model.session?.profile.id;
  return <Workspace key={identity} model={model} />;
}

function Workspace({ model }) {
  const [stack, setStack] = useState([]);
  const [tab, setTab] = useState('home');
  const [draft, setDraft] = useState(newDraft);
  const screen = stack[stack.length - 1];
  const supervisor = model.session && model.session.profile.role !== 'TECHNICIAN';

  const back = useCallback(() => setStack((current) => current.slice(0, -1)), []);
  const onBack = useCallback(() => {
    if (screen?.name === 'writeReport') {
      for (const photo of draft.photos) {
        try { discardPhoto(photo); } catch {}
      }
      setDraft(newDraft());
    }
    back();
  }, [back, draft.photos, screen?.name]);

  const open = useCallback((name, params = {}) => {
    if (name === 'writeReport') setDraft(newDraft());
    setStack((current) => [...current, { name, ...params }]);
  }, []);
  const onTab = useCallback((key) => { setTab(key); setStack([]); }, []);
  useEffect(() => {
    if (Platform.OS === 'web') return undefined;
    const listener = BackHandler.addEventListener('hardwareBackPress', () => {
      if (stack.length) { onBack(); return true; }
      if (tab !== 'home') { setTab('home'); return true; }
      return false;
    });
    return () => listener.remove();
  }, [onBack, stack.length, tab]);

  const mission = model.feed.missions.find((item) => item.id === screen?.id);
  const props = { model, mission, open, back: onBack, supervisor, id: screen?.id, reportId: screen?.reportId };
  const showTabs = model.session && !screen && !model.starting;
  const technicianBlue = model.session?.profile.role === 'TECHNICIAN'
    && (['detail', 'navigation', 'writeReport', 'sync'].includes(screen?.name) || (!screen && tab === 'missions'));
  const darkTop = screen?.name === 'capture' || (!screen && tab === 'home' && model.session?.profile.role === 'SUPERVISOR');
  const topColor = technicianBlue ? colors.blueDark : darkTop ? colors.navy : colors.surface;
  let content;
  if (model.starting) content = <Loading />;
  else if (!model.session) {
    if (screen?.name === 'settings') {
      content = <Settings {...props} onSaved={screen.forSignup ? () => { back(); open('signup'); } : back} />;
    }
    else if (screen?.name === 'signup') content = <SignUp {...props} />;
    else content = <Login model={model} onSettings={() => open('settings')}
      onSignUp={() => open(model.server ? 'signup' : 'settings', { forSignup: !model.server })} />;
  }
  else if (screen) {
    switch (screen.name) {
      case 'detail': content = <MissionDetails {...props} />; break;
      case 'navigation': content = <MissionsMap {...props} navigation />; break;
      case 'mapScreen': content = <MissionsMap {...props} />; break;
      case 'create': content = <CreateMission {...props} back={back} />; break;
      case 'assign': content = <AssignTechnician {...props} />; break;
      case 'stats': content = <Stats {...props} />; break;
      case 'technician': content = <Technician {...props} />; break;
      case 'addTechnician': content = <AddTechnician {...props} />; break;
      case 'writeReport': content = <WriteReport {...props} draft={draft} setDraft={setDraft} back={back} exit={onBack} />; break;
      case 'capture': content = <Capture back={back} onPhoto={(photo) =>
        setDraft((current) => ({ ...current, photos: [...current.photos, photo] }))} />; break;
      case 'reviewQueue': content = <ReviewQueue {...props} />; break;
      case 'reports': content = <MissionReports {...props} />; break;
      case 'review': content = <ReviewReport {...props} />; break;
      case 'sync': content = <SyncScreen {...props} />; break;
      default: content = <Loading />;
    }
  } else {
    switch (tab) {
      case 'missions': content = <Missions {...props} />; break;
      case 'map': content = <MissionsMap {...props} back={null} />; break;
      case 'team': content = <Team {...props} />; break;
      case 'profile': content = <Profile {...props} />; break;
      default: content = <Home {...props} onProfile={() => onTab('profile')} onMissions={() => onTab('missions')} />;
    }
  }

  return <View style={styles.shell}>
    <SafeAreaView edges={['top', 'left', 'right']} style={[styles.app, { backgroundColor: topColor }]}>
      <StatusBar style={technicianBlue || darkTop ? 'light' : 'dark'} />
      <View style={styles.content}>{content}</View>
      {showTabs && <NavigationTabs tab={tab} supervisor={supervisor} onTab={onTab} />}
      <SafeAreaView edges={['bottom']} style={{ backgroundColor: screen?.name === 'capture' ? '#16181c' : colors.surface }} />
    </SafeAreaView>
  </View>;
}

export default function App() {
  return <SafeAreaProvider>
    <FieldOps />
  </SafeAreaProvider>;
}

const styles = StyleSheet.create({
  shell: { flex: 1, alignItems: 'center', backgroundColor: '#eaf0fa' },
  app: { flex: 1, width: '100%', maxWidth: Platform.OS === 'web' ? 480 : undefined,
    backgroundColor: colors.surface },
  content: { flex: 1, backgroundColor: colors.background },
});
