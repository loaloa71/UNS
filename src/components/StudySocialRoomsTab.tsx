import { useEffect, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  Check,
  Cloud,
  Copy,
  Loader2,
  LogIn,
  LogOut,
  MessageCircle,
  Play,
  Plus,
  Search,
  Send,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  auth,
  signInWithGoogleForStudy,
  signOutFromStudy,
} from '../lib/firebase';
import {
  createOrJoinCloudRoom,
  ensureCloudStudentProfile,
  followFriendCloud,
  FriendEntry,
  getOrCreateLocalProfile,
  loadLocalFriends,
  lookupFriendByStudyId,
  normalizeStudyIdInput,
  respondToInviteCloud,
  RoomMemberEntry,
  saveLocalFriends,
  saveLocalProfile,
  sendRoomInviteCloud,
  StudentProfile,
  StudyInviteEntry,
  subscribeFollowingCloud,
  subscribeMyInvitesCloud,
  subscribeRoomMembersCloud,
  unfollowFriendCloud,
  updateCloudStudentProfile,
} from '../utils/studySocialService';
import { StudyRoomInfo } from './StudyLockOverlay';
import { StudyRoomChatPanel } from './StudyRoomChatPanel';

const SAVED_ROOM_KEY = 'uns_study_room_v1';

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

interface StudySocialRoomsTabProps {
  defaultName: string;
  chatMuted: boolean;
  onToggleChatMute: () => void;
  onLaunchRoomSession: (
    room: StudyRoomInfo,
    durationMin: number,
    profile: StudentProfile,
    isCloudConnected: boolean
  ) => void;
  onNotify: (msg: string) => void;
}

export function StudySocialRoomsTab({
  defaultName,
  chatMuted,
  onToggleChatMute,
  onLaunchRoomSession,
  onNotify,
}: StudySocialRoomsTabProps) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);

  const [profile, setProfile] = useState<StudentProfile>(() =>
    getOrCreateLocalProfile(defaultName)
  );
  const [editingProfile, setEditingProfile] = useState(false);
  const [draftName, setDraftName] = useState(profile.displayName);
  const [draftStatus, setDraftStatus] = useState(profile.statusText);

  const [friends, setFriends] = useState<FriendEntry[]>(() => loadLocalFriends());
  const [invites, setInvites] = useState<StudyInviteEntry[]>([]);

  const [friendSearchInput, setFriendSearchInput] = useState('');
  const [searchingFriend, setSearchingFriend] = useState(false);
  const [searchResult, setSearchResult] = useState<FriendEntry | null>(null);
  const [searchNotFound, setSearchNotFound] = useState(false);

  const [activeRoom, setActiveRoom] = useState<StudyRoomInfo | null>(() => {
    try {
      const raw = window.localStorage.getItem(SAVED_ROOM_KEY);
      return raw ? (JSON.parse(raw) as StudyRoomInfo) : null;
    } catch {
      return null;
    }
  });
  const [roomMembers, setRoomMembers] = useState<RoomMemberEntry[]>([]);
  const [roomSubTab, setRoomSubTab] = useState<'members' | 'chat'>('members');
  const [inviteDrawerOpen, setInviteDrawerOpen] = useState(false);
  const [invitedUids, setInvitedUids] = useState<string[]>([]);

  const [newRoomName, setNewRoomName] = useState('جلسة مراجعة الفجر');
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [roomDurationMin, setRoomDurationMin] = useState(50);
  const [roomBusy, setRoomBusy] = useState(false);

  const isCloudConnected = Boolean(firebaseUser && firebaseUser.emailVerified);

  // Track Auth state
  useEffect(() => {
    return onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
    });
  }, []);

  // Load or create cloud profile once authenticated
  useEffect(() => {
    if (!authReady || !firebaseUser?.emailVerified) return;
    let cancelled = false;
    void ensureCloudStudentProfile(
      firebaseUser.uid,
      defaultName || firebaseUser.displayName || profile.displayName
    )
      .then((cloudProfile) => {
        if (!cancelled) {
          setProfile(cloudProfile);
          setDraftName(cloudProfile.displayName);
          setDraftStatus(cloudProfile.statusText);
          saveLocalProfile(cloudProfile);
        }
      })
      .catch(() => {
        if (!cancelled) {
          onNotify('تعذر مزامنة ملف الطالب الآن');
        }
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authReady, firebaseUser?.uid]);

  // Subscribe to cloud Following list & Incoming Room Invites
  useEffect(() => {
    if (!authReady || !firebaseUser?.emailVerified) return;
    const unsubFriends = subscribeFollowingCloud(firebaseUser.uid, (list) => {
      setFriends(list);
      saveLocalFriends(list);
    });
    const unsubInvites = subscribeMyInvitesCloud(firebaseUser.uid, (list) => {
      setInvites(list);
    });
    return () => {
      unsubFriends();
      unsubInvites();
    };
  }, [authReady, firebaseUser?.uid, firebaseUser?.emailVerified]);

  // Subscribe to active room live members
  useEffect(() => {
    if (!isCloudConnected || !activeRoom?.code) return;
    return subscribeRoomMembersCloud(activeRoom.code, setRoomMembers);
  }, [isCloudConnected, activeRoom?.code]);

  const handleSignIn = async () => {
    setSigningIn(true);
    try {
      await signInWithGoogleForStudy();
      onNotify('تم تفعيل المزامنة السحابية بين الهواتف');
    } catch {
      onNotify('تعذر تسجيل الدخول بجوجل حالياً — يمكنك الاستمرار بالوضع المحلي');
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOutFromStudy();
    setProfile(getOrCreateLocalProfile(defaultName));
    setFriends(loadLocalFriends());
    setInvites([]);
    setRoomMembers([]);
    onNotify('تم التبديل إلى الوضع المحلي');
  };

  const handleSaveProfile = async () => {
    const updated: StudentProfile = {
      ...profile,
      displayName: draftName.trim().slice(0, 50) || 'طالب علم',
      statusText: draftStatus.trim().slice(0, 100),
    };
    setProfile(updated);
    saveLocalProfile(updated);
    setEditingProfile(false);
    if (isCloudConnected) {
      try {
        await updateCloudStudentProfile(updated);
      } catch {
        onNotify('تم الحفظ محلياً، تعذر التحديث السحابي');
        return;
      }
    }
    onNotify('تم حفظ ملفك التعريفي بنجاح');
  };

  const handleSearchFriend = async () => {
    const normalized = normalizeStudyIdInput(friendSearchInput);
    if (!normalized) {
      onNotify('أدخل كود الصديق بالصيغة الصحيحة مثل #UNS-4821');
      return;
    }
    if (normalized.studyId === profile.studyId) {
      onNotify('هذا هو كود التعريف الخاص بك');
      return;
    }

    setSearchingFriend(true);
    setSearchResult(null);
    setSearchNotFound(false);

    try {
      if (isCloudConnected) {
        const found = await lookupFriendByStudyId(normalized.studyId);
        if (found) {
          setSearchResult(found);
        } else {
          setSearchNotFound(true);
        }
      } else {
        // Instant local demo preview so user can test follow + invite immediately
        setSearchResult({
          targetUid: `local-${normalized.dirCode.toLowerCase()}`,
          studyId: normalized.studyId,
          displayName: `زميل مذاكرة (${normalized.dirCode.slice(-4)})`,
          isLocalDemo: true,
        });
      }
    } catch {
      onNotify('تعذر البحث عن الكود الآن');
    } finally {
      setSearchingFriend(false);
    }
  };

  const handleFollowFriend = async (friend: FriendEntry) => {
    if (friends.some((f) => f.targetUid === friend.targetUid)) {
      onNotify('تتابع هذا الصديق بالفعل');
      return;
    }
    if (isCloudConnected && !friend.isLocalDemo) {
      try {
        await followFriendCloud(profile.uid, friend);
      } catch {
        onNotify('تعذر متابعة الصديق حالياً');
        return;
      }
    } else {
      const next = [friend, ...friends];
      setFriends(next);
      saveLocalFriends(next);
    }
    setSearchResult(null);
    setFriendSearchInput('');
    onNotify(`تمت متابعة ${friend.displayName}`);
  };

  const handleUnfollow = async (friend: FriendEntry) => {
    if (isCloudConnected && !friend.isLocalDemo) {
      try {
        await unfollowFriendCloud(profile.uid, friend.targetUid);
      } catch {
        onNotify('تعذر إلغاء المتابعة');
        return;
      }
    } else {
      const next = friends.filter((f) => f.targetUid !== friend.targetUid);
      setFriends(next);
      saveLocalFriends(next);
    }
    onNotify(`تمت إزالة ${friend.displayName}`);
  };

  const persistActiveRoom = (room: StudyRoomInfo | null) => {
    setActiveRoom(room);
    setInvitedUids([]);
    try {
      if (room) {
        window.localStorage.setItem(SAVED_ROOM_KEY, JSON.stringify(room));
      } else {
        window.localStorage.removeItem(SAVED_ROOM_KEY);
      }
    } catch {
      // ignore
    }
  };

  const handleCreateRoom = async () => {
    const cleanName = newRoomName.trim().slice(0, 60) || 'غرفة مذاكرة';
    const code = generateRoomCode();
    setRoomBusy(true);
    try {
      if (isCloudConnected) {
        await createOrJoinCloudRoom({
          roomCode: code,
          roomName: cleanName,
          durationMinutes: roomDurationMin,
          profile,
          createIfMissing: true,
        });
      }
      persistActiveRoom({
        code,
        name: cleanName,
        participants: [profile.displayName],
      });
      onNotify(`تم إنشاء غرفة «${cleanName}» بالكود ${code}`);
    } catch {
      onNotify('تعذر إنشاء الغرفة الآن');
    } finally {
      setRoomBusy(false);
    }
  };

  const handleJoinRoom = async (codeOverride?: string, nameOverride?: string) => {
    const code = (codeOverride ?? joinCodeInput)
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '');
    if (code.length < 4) {
      onNotify('أدخل كود الغرفة الصحيح (4-6 أحرف أو أرقام)');
      return;
    }
    setRoomBusy(true);
    try {
      if (isCloudConnected) {
        const cloudRoom = await createOrJoinCloudRoom({
          roomCode: code,
          roomName: nameOverride || `غرفة ${code}`,
          durationMinutes: roomDurationMin,
          profile,
          createIfMissing: false,
        });
        if (!cloudRoom) {
          onNotify('لم يتم العثور على غرفة بهذا الكود');
          return;
        }
        persistActiveRoom({
          code: cloudRoom.code,
          name: cloudRoom.name,
          participants: [profile.displayName],
        });
        setRoomDurationMin(cloudRoom.durationMinutes);
      } else {
        persistActiveRoom({
          code,
          name: nameOverride || `غرفة ${code}`,
          participants: [profile.displayName, 'أعضاء الغرفة'],
        });
      }
      setJoinCodeInput('');
      onNotify(`تم الانضمام إلى الغرفة ${code}`);
    } catch {
      onNotify('تعذر الانضمام للغرفة الآن');
    } finally {
      setRoomBusy(false);
    }
  };

  const handleInviteFriend = async (friend: FriendEntry) => {
    if (!activeRoom) return;
    if (isCloudConnected && !friend.isLocalDemo) {
      try {
        await sendRoomInviteCloud({
          recipientUid: friend.targetUid,
          roomCode: activeRoom.code,
          roomName: activeRoom.name,
          fromUid: profile.uid,
          fromName: profile.displayName,
          durationMinutes: roomDurationMin,
        });
      } catch {
        onNotify('تعذر إرسال الدعوة لهذا الصديق');
        return;
      }
    }
    setInvitedUids((prev) => [...prev, friend.targetUid]);
    onNotify(`تم إرسال دعوة انضمام إلى ${friend.displayName}`);
  };

  const handleAcceptInvite = async (inv: StudyInviteEntry) => {
    if (isCloudConnected) {
      try {
        await respondToInviteCloud(profile.uid, inv.id, 'accepted');
      } catch {
        // continue joining
      }
    }
    setInvites((prev) => prev.filter((item) => item.id !== inv.id));
    await handleJoinRoom(inv.roomCode, inv.roomName);
  };

  const handleDismissInvite = async (inv: StudyInviteEntry) => {
    if (isCloudConnected) {
      try {
        await respondToInviteCloud(profile.uid, inv.id, 'dismissed');
      } catch {
        // ignore
      }
    }
    setInvites((prev) => prev.filter((item) => item.id !== inv.id));
  };

  const displayedParticipants =
    isCloudConnected && roomMembers.length > 0
      ? roomMembers.map((m) => m.displayName)
      : activeRoom?.participants ?? [];

  return (
    <div className="space-y-4">
      {/* Cloud Sync Bar */}
      <div className="flex items-center justify-between gap-2 rounded-2xl bg-[#eef6f2] px-3.5 py-2.5 ring-1 ring-[#cce2d7]">
        <div className="flex min-w-0 items-center gap-2">
          <Cloud
            className={`h-4 w-4 shrink-0 ${
              isCloudConnected ? 'text-[#146c53]' : 'text-[#8c6a1c]'
            }`}
            aria-hidden="true"
          />
          <div className="min-w-0">
            <p className="truncate text-[11px] font-bold text-[#0d4f3c]">
              {isCloudConnected
                ? 'المزامنة المباشرة بين الهواتف مفعّلة'
                : 'الوضع المحلي جاهز للتجربة الفورية'}
            </p>
            <p className="truncate text-[10px] text-[#566b63]">
              {isCloudConnected
                ? 'الأصدقاء والدعوات والشات تتحدث لحظياً'
                : 'سجّل الدخول بجوجل لمشاركة الغرف والشات مع أصدقائك'}
            </p>
          </div>
        </div>
        {isCloudConnected ? (
          <button
            type="button"
            onClick={() => void handleSignOut()}
            aria-label="تسجيل الخروج"
            className="flex shrink-0 items-center gap-1 rounded-xl bg-white px-2.5 py-1.5 text-[10.5px] font-bold text-[#566b63] ring-1 ring-[#e2ebe7]"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>خروج</span>
          </button>
        ) : (
          <button
            type="button"
            disabled={signingIn}
            onClick={() => void handleSignIn()}
            className="flex shrink-0 items-center gap-1 rounded-xl bg-[#0d4f3c] px-3 py-1.5 text-[10.5px] font-bold text-white active:scale-95 disabled:opacity-60"
          >
            {signingIn ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>دخول</span>
          </button>
        )}
      </div>

      {/* Student Mini Profile Card */}
      <div className="rounded-3xl bg-white p-4 shadow-sm ring-1 ring-[#e2ebe7]">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <span className="text-[10.5px] font-bold text-[#146c53]">
              ملفك التعريفي للمذاكرة
            </span>
            <h4 className="mt-0.5 truncate text-sm font-bold text-[#172621]">
              {profile.displayName}
            </h4>
            {profile.statusText && (
              <p className="mt-0.5 truncate text-[11px] text-[#566b63]">
                {profile.statusText}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              navigator.clipboard?.writeText(profile.studyId).catch(() => {});
              onNotify(`تم نسخ كودك التعريفي: ${profile.studyId}`);
            }}
            className="flex shrink-0 items-center gap-1.5 rounded-xl bg-[#faf4e4] px-2.5 py-1.5 text-[11px] font-extrabold text-[#7d5d14] ring-1 ring-[#e6d5a3]"
          >
            <span dir="ltr" className="tracking-wider">
              {profile.studyId}
            </span>
            <Copy className="h-3 w-3" aria-hidden="true" />
          </button>
        </div>

        {editingProfile ? (
          <div className="mt-3 space-y-2 border-t border-[#eef3f0] pt-3">
            <input
              type="text"
              maxLength={50}
              value={draftName}
              onChange={(e) => setDraftName(e.target.value)}
              placeholder="الاسم المعروض..."
              className="w-full rounded-xl border border-[#e2ebe7] bg-[#f8fbf9] px-3 py-2 text-xs"
            />
            <input
              type="text"
              maxLength={100}
              value={draftStatus}
              onChange={(e) => setDraftStatus(e.target.value)}
              placeholder="حالة المذاكرة (اختياري)..."
              className="w-full rounded-xl border border-[#e2ebe7] bg-[#f8fbf9] px-3 py-2 text-xs"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => void handleSaveProfile()}
                className="flex-1 rounded-xl bg-[#0d4f3c] py-2 text-xs font-bold text-white"
              >
                حفظ التعديلات
              </button>
              <button
                type="button"
                onClick={() => setEditingProfile(false)}
                className="rounded-xl bg-[#eef3f0] px-4 py-2 text-xs font-bold text-[#566b63]"
              >
                إلغاء
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => {
              setDraftName(profile.displayName);
              setDraftStatus(profile.statusText);
              setEditingProfile(true);
            }}
            className="mt-2.5 text-[11px] font-bold text-[#146c53] hover:underline"
          >
            تعديل الاسم والحالة
          </button>
        )}
      </div>

      {/* Incoming One-Click Invites */}
      {invites.length > 0 && (
        <div className="space-y-2 rounded-3xl bg-[#faf4e4] p-3.5 ring-1 ring-[#e6d5a3]">
          <p className="text-xs font-bold text-[#7d5d14]">
            دعوات انضمام واردة ({invites.length})
          </p>
          {invites.map((inv) => (
            <div
              key={inv.id}
              className="flex items-center justify-between gap-2 rounded-2xl bg-white p-2.5 shadow-sm"
            >
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-[#172621]">
                  {inv.roomName}
                </p>
                <p className="truncate text-[10.5px] text-[#566b63]">
                  دعوة من {inv.fromName} · {inv.durationMinutes} دقيقة
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => void handleAcceptInvite(inv)}
                  className="rounded-xl bg-[#146c53] px-3 py-1.5 text-[11px] font-bold text-white"
                >
                  انضمام
                </button>
                <button
                  type="button"
                  aria-label="تجاهل الدعوة"
                  onClick={() => void handleDismissInvite(inv)}
                  className="flex h-7 w-7 items-center justify-center rounded-xl bg-[#f3f6f4] text-[#6a7f77]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Active Study Room Card (Members + 1-Click Invite + Live Chat) */}
      {activeRoom && (
        <div className="overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-[#c7e0d5]">
          <div className="bg-gradient-to-bl from-[#0d4f3c] to-[#176e56] p-4 text-white">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="text-[10.5px] font-bold text-[#f3dc9a]">
                  الغرفة النشطة حالياً
                </span>
                <h3 className="mt-0.5 text-base font-bold">{activeRoom.name}</h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(activeRoom.code).catch(() => {});
                  onNotify(`تم نسخ كود الغرفة: ${activeRoom.code}`);
                }}
                className="flex items-center gap-1.5 rounded-xl bg-white/15 px-3 py-1.5 text-xs font-bold text-[#f3dc9a] ring-1 ring-white/20"
              >
                <span dir="ltr" className="tracking-widest">
                  {activeRoom.code}
                </span>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-3 flex items-center gap-2">
              <select
                value={roomDurationMin}
                onChange={(e) => setRoomDurationMin(Number(e.target.value))}
                className="rounded-xl bg-black/25 px-2.5 py-2.5 text-xs font-bold text-white ring-1 ring-white/20"
              >
                <option value={25}>25 دقيقة</option>
                <option value={50}>50 دقيقة</option>
                <option value={90}>90 دقيقة</option>
                <option value={120}>ساعتان</option>
              </select>
              <button
                type="button"
                onClick={() =>
                  onLaunchRoomSession(
                    { ...activeRoom, participants: displayedParticipants },
                    roomDurationMin,
                    profile,
                    isCloudConnected
                  )
                }
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#e4c678] py-2.5 text-xs font-bold text-[#0c2d23] active:scale-[0.98]"
              >
                <Play className="h-4 w-4" aria-hidden="true" />
                <span>دخول الجلسة المقفولة</span>
              </button>
            </div>
          </div>

          {/* Room Inner Sub-Tabs: Members & Invites | Group Chat */}
          <div className="grid grid-cols-2 gap-1 bg-[#f1f6f4] p-1">
            <button
              type="button"
              onClick={() => setRoomSubTab('members')}
              className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-[11px] font-bold ${
                roomSubTab === 'members'
                  ? 'bg-white text-[#0d4f3c] shadow-sm'
                  : 'text-[#566b63]'
              }`}
            >
              <Users className="h-3.5 w-3.5" aria-hidden="true" />
              <span>الأعضاء والدعوات</span>
            </button>
            <button
              type="button"
              onClick={() => setRoomSubTab('chat')}
              className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-[11px] font-bold ${
                roomSubTab === 'chat'
                  ? 'bg-white text-[#0d4f3c] shadow-sm'
                  : 'text-[#566b63]'
              }`}
            >
              <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
              <span>المحادثة / الشات</span>
            </button>
          </div>

          <div className="p-3.5">
            {roomSubTab === 'members' ? (
              <div className="space-y-3">
                <div className="flex flex-wrap gap-1.5">
                  {displayedParticipants.map((p, idx) => (
                    <span
                      key={`${p}-${idx}`}
                      className="flex items-center gap-1 rounded-full bg-[#eef6f2] px-2.5 py-1 text-[11px] font-semibold text-[#0d4f3c]"
                    >
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                      {p}
                    </span>
                  ))}
                </div>

                {/* One-Click Invite Friends Button */}
                <button
                  type="button"
                  onClick={() => setInviteDrawerOpen((v) => !v)}
                  className="flex w-full items-center justify-center gap-1.5 rounded-2xl bg-[#faf4e4] py-2.5 text-xs font-bold text-[#7d5d14] ring-1 ring-[#e6d5a3]"
                >
                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>دعوة أصدقائي بنقرة واحدة ({friends.length})</span>
                </button>

                {inviteDrawerOpen && (
                  <div className="space-y-1.5 rounded-2xl bg-[#f8fbf9] p-2.5 ring-1 ring-[#e2ebe7]">
                    {friends.length === 0 ? (
                      <p className="py-2 text-center text-[11px] text-[#566b63]">
                        أضف أصدقاء المذاكرة بالأسفل أولاً لدعوتهم بنقرة واحدة.
                      </p>
                    ) : (
                      friends.map((f) => {
                        const alreadyInvited = invitedUids.includes(f.targetUid);
                        return (
                          <div
                            key={f.targetUid}
                            className="flex items-center justify-between gap-2 rounded-xl bg-white px-3 py-2 ring-1 ring-[#eef3f0]"
                          >
                            <div className="min-w-0">
                              <p className="truncate text-xs font-bold text-[#172621]">
                                {f.displayName}
                              </p>
                              <p dir="ltr" className="text-right text-[10px] text-[#6a7f77]">
                                {f.studyId}
                              </p>
                            </div>
                            <button
                              type="button"
                              disabled={alreadyInvited}
                              onClick={() => void handleInviteFriend(f)}
                              className={`flex shrink-0 items-center gap-1 rounded-xl px-2.5 py-1.5 text-[10.5px] font-bold ${
                                alreadyInvited
                                  ? 'bg-[#e6f5ee] text-[#146c53]'
                                  : 'bg-[#0d4f3c] text-white'
                              }`}
                            >
                              {alreadyInvited ? (
                                <>
                                  <Check className="h-3 w-3" />
                                  <span>تمت الدعوة</span>
                                </>
                              ) : (
                                <span>دعوة</span>
                              )}
                            </button>
                          </div>
                        );
                      })
                    )}
                  </div>
                )}
              </div>
            ) : (
              <StudyRoomChatPanel
                roomCode={activeRoom.code}
                profile={profile}
                isCloudConnected={isCloudConnected}
                muted={chatMuted}
                onToggleMute={onToggleChatMute}
                onNotify={onNotify}
              />
            )}
          </div>
        </div>
      )}

      {/* Friends & Follow System */}
      <div className="rounded-3xl bg-white p-4 shadow-sm ring-1 ring-[#e2ebe7]">
        <div className="flex items-center gap-2">
          <UserPlus className="h-4 w-4 text-[#146c53]" aria-hidden="true" />
          <h4 className="text-xs font-bold text-[#172621]">
            أصدقاء المذاكرة والمتابعة ({friends.length})
          </h4>
        </div>
        <p className="mt-0.5 text-[10.5px] text-[#566b63]">
          ابحث عن صديقك باستخدام كوده التعريفي مثل <span dir="ltr">#UNS-4821</span> وتابعه.
        </p>

        <div className="mt-3 flex gap-2">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6a7f77]"
              aria-hidden="true"
            />
            <input
              type="text"
              dir="ltr"
              value={friendSearchInput}
              onChange={(e) => setFriendSearchInput(e.target.value.toUpperCase())}
              onKeyDown={(e) => {
                if (e.key === 'Enter') void handleSearchFriend();
              }}
              placeholder="#UNS-4821"
              className="w-full rounded-2xl border border-[#e2ebe7] bg-[#f8fbf9] py-2 pr-8 pl-3 text-center text-xs font-bold tracking-wider uppercase outline-none focus:border-[#146c53]"
            />
          </div>
          <button
            type="button"
            disabled={searchingFriend}
            onClick={() => void handleSearchFriend()}
            className="shrink-0 rounded-2xl bg-[#0d4f3c] px-4 py-2 text-xs font-bold text-white disabled:opacity-60"
          >
            {searchingFriend ? <Loader2 className="h-4 w-4 animate-spin" /> : 'بحث'}
          </button>
        </div>

        {searchNotFound && (
          <p className="mt-2 rounded-xl bg-[#f5f8f6] py-2 text-center text-[11px] text-[#566b63]">
            لم يتم العثور على طالب بهذا الكود
          </p>
        )}

        {searchResult && (
          <div className="mt-2.5 flex items-center justify-between gap-2 rounded-2xl bg-[#eef6f2] px-3 py-2.5 ring-1 ring-[#cce2d7]">
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-[#0d4f3c]">
                {searchResult.displayName}
              </p>
              <p dir="ltr" className="text-right text-[10.5px] font-semibold text-[#566b63]">
                {searchResult.studyId}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void handleFollowFriend(searchResult)}
              className="flex shrink-0 items-center gap-1 rounded-xl bg-[#146c53] px-3 py-1.5 text-[11px] font-bold text-white"
            >
              <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>متابعة</span>
            </button>
          </div>
        )}

        {friends.length > 0 && (
          <div className="mt-3 space-y-1.5 border-t border-[#eef3f0] pt-3">
            {friends.map((friend) => (
              <div
                key={friend.targetUid}
                className="flex items-center justify-between gap-2 rounded-2xl bg-[#f8fbf9] px-3 py-2 ring-1 ring-[#eef3f0]"
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-[#172621]">
                    {friend.displayName}
                  </p>
                  <p dir="ltr" className="text-right text-[10px] text-[#6a7f77]">
                    {friend.studyId}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  {activeRoom && (
                    <button
                      type="button"
                      disabled={invitedUids.includes(friend.targetUid)}
                      onClick={() => void handleInviteFriend(friend)}
                      className="rounded-xl bg-[#faf4e4] px-2.5 py-1 text-[10.5px] font-bold text-[#7d5d14] ring-1 ring-[#e6d5a3] disabled:opacity-60"
                    >
                      {invitedUids.includes(friend.targetUid) ? 'دُعي' : 'دعوة'}
                    </button>
                  )}
                  <button
                    type="button"
                    aria-label="إلغاء المتابعة"
                    onClick={() => void handleUnfollow(friend)}
                    className="flex h-7 w-7 items-center justify-center rounded-xl bg-white text-[#6a7f77] ring-1 ring-[#e2ebe7] hover:text-[#a02c22]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Create Room */}
      <div className="rounded-3xl bg-white p-4 shadow-sm ring-1 ring-[#e2ebe7]">
        <h4 className="text-xs font-bold text-[#172621]">
          إنشاء غرفة مذاكرة جديدة
        </h4>
        <div className="mt-2.5 flex gap-2">
          <input
            type="text"
            maxLength={60}
            value={newRoomName}
            onChange={(e) => setNewRoomName(e.target.value)}
            placeholder="اسم الغرفة..."
            className="flex-1 rounded-2xl border border-[#e2ebe7] bg-[#f8fbf9] px-3 py-2.5 text-xs outline-none focus:border-[#146c53]"
          />
          <button
            type="button"
            disabled={roomBusy}
            onClick={() => void handleCreateRoom()}
            className="flex shrink-0 items-center gap-1 rounded-2xl bg-[#0d4f3c] px-4 py-2.5 text-xs font-bold text-white active:scale-95 disabled:opacity-60"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>إنشاء</span>
          </button>
        </div>
      </div>

      {/* Join Room by Code */}
      <div className="rounded-3xl bg-white p-4 shadow-sm ring-1 ring-[#e2ebe7]">
        <h4 className="text-xs font-bold text-[#172621]">
          الانضمام لغرفة عبر الكود
        </h4>
        <div className="mt-2.5 flex gap-2">
          <input
            type="text"
            dir="ltr"
            value={joinCodeInput}
            onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
            placeholder="مثال: UNS45K"
            maxLength={8}
            className="flex-1 rounded-2xl border border-[#e2ebe7] bg-[#f8fbf9] px-3 py-2.5 text-center text-xs font-bold tracking-widest uppercase outline-none focus:border-[#146c53]"
          />
          <button
            type="button"
            disabled={roomBusy}
            onClick={() => void handleJoinRoom()}
            className="shrink-0 rounded-2xl bg-[#eef6f2] px-4 py-2.5 text-xs font-bold text-[#0d4f3c] ring-1 ring-[#146c53]/25 active:scale-95 disabled:opacity-60"
          >
            انضمام
          </button>
        </div>
      </div>
    </div>
  );
}
