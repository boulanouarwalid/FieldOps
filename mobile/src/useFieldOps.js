import { useCallback, useEffect, useRef, useState } from 'react';
import NetInfo from '@react-native-community/netinfo';
import * as Crypto from 'expo-crypto';
import { defaultServer, request, serverAddress } from './api';
import { appendPhoto, discardPhoto } from './attachments';
import { getData, getSession, setData, setSession } from './storage';

const emptyFeed = { dashboard: null, missions: [], users: [] };
const keyFor = (session, kind) => 'fieldops:' + session.server + ':' + session.profile.id + ':' + kind;

export function useFieldOps() {
  const [session, updateSession] = useState(null);
  const [server, updateServer] = useState(defaultServer);
  const [feed, updateFeed] = useState(emptyFeed);
  const [pending, updatePending] = useState([]);
  const [online, setOnline] = useState(true);
  const [starting, setStarting] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [notice, setNotice] = useState('');
  const current = useRef(null);
  const refreshTask = useRef(null);
  const syncTask = useRef(null);
  const queueWrite = useRef(Promise.resolve());

  const writeQueue = useCallback((account, change) => {
    const task = queueWrite.current.then(async () => {
      const key = keyFor(account, 'queue');
      const next = change((await getData(key)) || []);
      await setData(key, next);
      if (current.current === account) updatePending(next);
      return next;
    });
    queueWrite.current = task.catch(() => {});
    return task;
  }, []);

  const signOut = useCallback(async () => {
    current.current = null;
    updateSession(null);
    updateFeed(emptyFeed);
    updatePending([]);
    setNotice('');
    await setSession(null);
  }, []);

  const call = useCallback((account, path, options) => request(account.server, path, {
    ...options, token: account.token,
  }), []);

  const refresh = useCallback(async (account = current.current) => {
    if (!account) return;
    if (refreshTask.current?.account === account) return refreshTask.current.promise;
    const refreshJob = { account };
    refreshTask.current = refreshJob;
    refreshJob.promise = (async () => {
      setRefreshing(true);
      try {
        const [dashboard, missions, users] = await Promise.all([
          call(account, '/api/dashboard'),
          call(account, '/api/missions'),
          account.profile.role === 'TECHNICIAN' ? Promise.resolve([]) : call(account, '/api/users'),
        ]);
        if (current.current !== account) return;
        const updated = { dashboard, missions, users };
        updateFeed(updated);
        setNotice('');
        await setData(keyFor(account, 'feed'), updated);
      } catch (error) {
        if (current.current !== account) return;
        if (error.status === 401) {
          await signOut();
          setNotice('Your session expired. Sign in again to sync saved reports.');
        } else {
          setNotice(error.message);
        }
      } finally {
        if (refreshTask.current === refreshJob) {
          refreshTask.current = null;
          setRefreshing(false);
        }
      }
    })();
    return refreshJob.promise;
  }, [call, signOut]);

  const sync = useCallback(async (account = current.current) => {
    if (!account || syncTask.current) return;
    const syncJob = { account };
    syncTask.current = syncJob;
    setSyncing(true);
    let changed = false;
    try {
      const queue = (await getData(keyFor(account, 'queue'))) || [];
      for (const entry of queue) {
        if (current.current !== account) break;
        if (entry.error) continue;
        try {
          const report = await call(account, '/api/reports', { method: 'POST', body: entry.report });
          for (const photo of entry.photos) {
            const form = new FormData();
            await appendPhoto(form, photo);
            await call(account, '/api/reports/' + report.id + '/photos/' + photo.id, { method: 'PUT', body: form });
          }
          await writeQueue(account, (items) => items.filter((item) => item.report.clientRequestId !== entry.report.clientRequestId));
          for (const photo of entry.photos) {
            try { discardPhoto(photo); } catch {}
          }
          changed = true;
        } catch (error) {
          if (error.status === 401) {
            if (current.current === account) {
              await signOut();
              setNotice('Your session expired. Sign in again to sync saved reports.');
            }
            break;
          }
          if (!error.status || error.status >= 500 || error.status === 429) break;
          await writeQueue(account, (items) => items.map((item) =>
            item.report.clientRequestId === entry.report.clientRequestId ? { ...item, error: error.message } : item));
        }
      }
    } catch (error) {
      if (current.current === account) setNotice(error.message);
    } finally {
      syncTask.current = null;
      setSyncing(false);
      if (changed && current.current === account) await refresh(account);
    }
  }, [call, refresh, signOut, writeQueue]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const [savedServer, saved] = await Promise.all([getData('fieldops.server'), getSession()]);
        const [cached, queue] = saved ? await Promise.all([
          getData(keyFor(saved, 'feed')), getData(keyFor(saved, 'queue')),
        ]) : [];
        if (!mounted) return;
        if (savedServer) updateServer(savedServer);
        if (saved) {
          current.current = saved;
          updateSession(saved);
          updateFeed(cached || emptyFeed);
          updatePending(queue || []);
          void refresh(saved);
        }
      } catch (error) {
        if (mounted) setNotice(error.message);
      } finally {
        if (mounted) setStarting(false);
      }
    })();
    return () => { mounted = false; };
  }, [refresh]);

  useEffect(() => NetInfo.addEventListener((network) => {
    setOnline(network.isConnected !== false && network.isInternetReachable !== false);
  }), []);

  useEffect(() => {
    if (!session || !online) return;
    void sync(session);
    const interval = setInterval(() => { void sync(session); }, 15000);
    return () => clearInterval(interval);
  }, [online, session, sync]);

  async function saveServer(value) {
    const address = serverAddress(value);
    await setData('fieldops.server', address);
    updateServer(address);
    return address;
  }

  async function signIn(username, password, address) {
    const base = serverAddress(address || server);
    const { token } = await request(base, '/api/auth/login', {
      method: 'POST', body: { email: username.trim(), password },
    });
    await establishSession(base, token);
  }

  async function signUp(fullName, email, password) {
    const base = serverAddress(server);
    const { token } = await request(base, '/api/auth/signup', {
      method: 'POST', body: { fullName: fullName.trim(), email: email.trim(), password },
    });
    await establishSession(base, token);
  }

  async function establishSession(base, token) {
    const profile = await request(base, '/api/users/me', { token });
    const saved = { server: base, profile, token };
    const [cached, queue] = await Promise.all([
      getData(keyFor(saved, 'feed')), getData(keyFor(saved, 'queue')),
      saveServer(base), setSession(saved),
    ]);
    current.current = saved;
    updateFeed(cached || emptyFeed);
    updatePending(queue || []);
    updateSession(saved);
    setNotice('');
    void refresh(saved);
  }

  async function perform(path, options) {
    const account = current.current;
    try {
      return await call(account, path, options);
    } catch (error) {
      if (error.status === 401 && current.current === account) {
        await signOut();
        setNotice('Your session expired. Sign in again.');
      }
      throw error;
    }
  }

  async function mutate(path, method, body) {
    const result = await perform(path, { method, body });
    await refresh();
    return result;
  }

  async function queueReport(missionId, description, coordinates, photos) {
    const account = current.current;
    const report = {
      clientRequestId: Crypto.randomUUID(), missionId, description, createdAt: new Date().toISOString(), ...coordinates,
    };
    await writeQueue(account, (items) => [...items, { report, photos }]);
    if (online) void sync(account);
  }

  async function retryPending() {
    const account = current.current;
    if (!online || !account || syncTask.current) return;
    await writeQueue(account, (items) => items.map(({ error, ...item }) => item));
    await sync(account);
  }

  return {
    session, server, feed, pending, online, starting, refreshing, syncing, notice,
    refresh: () => refresh(), saveServer, signIn, signUp, signOut, perform, mutate, queueReport, retryPending,
  };
}
