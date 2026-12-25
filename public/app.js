(() => {
  const TOTAL_DAYS = 111;
  const API_BASE =
    (window.__HATCHABLE__ && window.__HATCHABLE__.api) || '/api';

  const QUICK_TOPICS = [
    'Basics & Math',
    'Conditionals & Loops',
    'Arrays',
    'Strings',
    'Pointers',
    'Recursion',
    'Searching',
    'Sorting',
    'Bit Manipulation',
    'Linked List',
    'Stack & Queue',
    'Hashing',
    'Trees',
    'Graphs',
    'Dynamic Programming',
  ];

  const state = {
    currentUser: null,
    viewingUser: null, // null when viewing own tracker, else read-only student obj
    challenges: [],
    activeChallengeId: null,
    challengeBadges: [],
    activeStats: null,
    onboardingComplete: false,
    leaderboard: [],
    lbPage: 1,
    lbTotalPages: 1,
    lbTotal: 0,
    facultyStudents: [],
    facPage: 1,
    facTotalPages: 1,
    facTotal: 0,
    facKpis: { total: 0, active: 0, behind: 0, inactive: 0 },
    facSearchTimer: null,
    adminEmails: [],
    facultyExpectedDays: 1,
    facultyFilter: 'All',
    facultySearch: '',
    activeTab: 'tracker',
    days: Array.from({ length: TOTAL_DAYS }, (_, i) => ({
      day_number: i + 1,
      problem_name: '',
      topic_tag: '',
      subtopic: '',
      learning_type: '',
      tags: [],
      status: 'Pending',
      notes: '',
      solved_date: '',
      updated_at: null,
    })),
    settings: {
      challenge_title: 'Your Challenge',
      subtitle: 'Make progress, one day at a time.',
      start_date: '2026-12-19',
      daily_goal: '1 problem / day',
    },
    myPrefs: {
      start_date: '2026-12-19',
      custom_title: '',
      target_days: 111,
    },
    activePrefs: {
      start_date: '2026-12-19',
      custom_title: '',
      target_days: 111,
    },
    selectedDay: 1,
    activeFilter: 'All',
    searchQuery: '',
    editorStatus: 'Pending',
    pendingResetToken: '',
    loginOtpSent: false,
    loginEmailVerified: false,
    loginHasPasskey: false,
    signupOtpSent: false,
    signupEmailVerified: false,
    signupHasPasskey: false,
    toastTimer: null,
  };

  const el = {
    bootLoader: document.getElementById('bootLoader'),
    authGateScreen: document.getElementById('authGateScreen'),
    appShell: document.getElementById('appShell'),
    challengeToolbar: document.getElementById('challengeToolbar'),
    badgeGalleryPanel: document.getElementById('badgeGalleryPanel'),
    challengeSwitcher: document.getElementById('challengeSwitcher'),
    addChallengeBtn: document.getElementById('addChallengeBtn'),
    restartChallengeBtn: document.getElementById('restartChallengeBtn'),
    pauseChallengeBtn: document.getElementById('pauseChallengeBtn'),
    visibilityChallengeBtn: document.getElementById('visibilityChallengeBtn'),
    historyChallengeBtn: document.getElementById('historyChallengeBtn'),
    attemptHistoryPanel: document.getElementById('attemptHistoryPanel'),
    attemptHistoryList: document.getElementById('attemptHistoryList'),
    closeAttemptHistoryBtn: document.getElementById('closeAttemptHistoryBtn'),

    authMainTabs: document.getElementById('authMainTabs'),
    authLegacyLinkRow: document.getElementById('authLegacyLinkRow'),
    gateTabSignIn: document.getElementById('gateTabSignIn'),
    gateTabSignUp: document.getElementById('gateTabSignUp'),
    openClaimLink: document.getElementById('openClaimLink'),
    openForgotBtn: document.getElementById('openForgotBtn'),
    gateLoginForm: document.getElementById('gateLoginForm'),
    loginEmail: document.getElementById('loginEmail'),
    loginCodeField: document.getElementById('loginCodeField'),
    loginVerificationCode: document.getElementById('loginVerificationCode'),
    loginPassword: document.getElementById('loginPassword'),
    gateLoginError: document.getElementById('gateLoginError'),
    gateLoginSubmitBtn: document.getElementById('gateLoginSubmitBtn'),

    gateSignUpForm: document.getElementById('gateSignUpForm'),
    signupName: document.getElementById('signupName'),
    signupRollNo: document.getElementById('signupRollNo'),
    signupUsername: document.getElementById('signupUsername'),
    signupEmail: document.getElementById('signupEmail'),
    signupCodeField: document.getElementById('signupCodeField'),
    signupVerificationCode: document.getElementById('signupVerificationCode'),
    signupPassword: document.getElementById('signupPassword'),
    signupConfirmPassword: document.getElementById('signupConfirmPassword'),
    onboardingScreen: document.getElementById('onboardingScreen'),
    onboardingLogoutBtn: document.getElementById('onboardingLogoutBtn'),
    onboardingForm: document.getElementById('onboardingForm'),
    onboardCategory: document.getElementById('onboardCategory'),
    onboardCustomCategory: document.getElementById('onboardCustomCategory'),
    customCategoryWrap: document.getElementById('customCategoryWrap'),
    customSubcategoryWrap: document.getElementById('customSubcategoryWrap'),
    onboardCustomSubcategory: document.getElementById('onboardCustomSubcategory'),
    onboardSubcategory: document.getElementById('onboardSubcategory'),
    onboardChallengeName: document.getElementById('onboardChallengeName'),
    challengeSuggestions: document.getElementById('challengeSuggestions'),
    onboardDuration: document.getElementById('onboardDuration'),
    onboardStartDateWrap: document.getElementById('onboardStartDateWrap'),
    onboardStartDate: document.getElementById('onboardStartDate'),
    onboardMotivation: document.getElementById('onboardMotivation'),
    onboardingError: document.getElementById('onboardingError'),
    onboardingSubmit: document.getElementById('onboardingSubmit'),
    badgeGallery: document.getElementById('badgeGallery'),
    badgeProgressLabel: document.getElementById('badgeProgressLabel'),
    nextBadgeHint: document.getElementById('nextBadgeHint'),
    badgeCelebration: document.getElementById('badgeCelebration'),
    badgeCelebrationTitle: document.getElementById('badgeCelebrationTitle'),
    badgeCelebrationMessage: document.getElementById('badgeCelebrationMessage'),
    badgeCelebrationNext: document.getElementById('badgeCelebrationNext'),
    badgeCelebrationProgressFill: document.getElementById('badgeCelebrationProgressFill'),
    badgeSoundToggle: document.getElementById('badgeSoundToggle'),
    closeBadgeCelebration: document.getElementById('closeBadgeCelebration'),
    continueBadgeCelebration: document.getElementById('continueBadgeCelebration'),
    signupCategory: document.getElementById('signupCategory'),
    gateSignUpError: document.getElementById('gateSignUpError'),
    gateSignUpSubmitBtn: document.getElementById('gateSignUpSubmitBtn'),

    gateForgotForm: document.getElementById('gateForgotForm'),
    forgotEmail: document.getElementById('forgotEmail'),
    gateForgotError: document.getElementById('gateForgotError'),
    gateForgotSuccess: document.getElementById('gateForgotSuccess'),
    gateForgotSubmitBtn: document.getElementById('gateForgotSubmitBtn'),
    backToSignInFromForgot: document.getElementById('backToSignInFromForgot'),

    gateResetForm: document.getElementById('gateResetForm'),
    resetNewPassword: document.getElementById('resetNewPassword'),
    resetConfirmPassword: document.getElementById('resetConfirmPassword'),
    gateResetError: document.getElementById('gateResetError'),
    gateResetSuccess: document.getElementById('gateResetSuccess'),
    gateResetSubmitBtn: document.getElementById('gateResetSubmitBtn'),
    backToSignInFromReset: document.getElementById('backToSignInFromReset'),

    gateClaimForm: document.getElementById('gateClaimForm'),
    claimUsername: document.getElementById('claimUsername'),
    claimEmail: document.getElementById('claimEmail'),
    claimPassword: document.getElementById('claimPassword'),
    gateClaimError: document.getElementById('gateClaimError'),
    gateClaimSubmitBtn: document.getElementById('gateClaimSubmitBtn'),
    backToSignInFromClaim: document.getElementById('backToSignInFromClaim'),

    challengeTitle: document.getElementById('challengeTitle'),
    challengeSubtitle: document.getElementById('challengeSubtitle'),
    currentUserAvatar: document.getElementById('currentUserAvatar'),
    currentUserName: document.getElementById('currentUserName'),
    currentUserRoleBadge: document.getElementById('currentUserRoleBadge'),
    currentUserHandle: document.getElementById('currentUserHandle'),
    syncPill: document.getElementById('syncPill'),
    syncText: document.getElementById('syncText'),
    exportBtn: document.getElementById('exportBtn'),
    customizeBtn: document.getElementById('customizeBtn'),
    settingsBtn: document.getElementById('settingsBtn'),
    logoutBtn: document.getElementById('logoutBtn'),

    tabTrackerBtn: document.getElementById('tabTrackerBtn'),
    tabLeaderboardBtn: document.getElementById('tabLeaderboardBtn'),
    tabExploreBtn: document.getElementById('tabExploreBtn'),
    tabFacultyBtn: document.getElementById('tabFacultyBtn'),
    communityCountBadge: document.getElementById('communityCountBadge'),
    trackerView: document.getElementById('trackerView'),
    leaderboardView: document.getElementById('leaderboardView'),
    exploreView: document.getElementById('exploreView'),
    exploreCategory: document.getElementById('exploreCategory'),
    exploreDuration: document.getElementById('exploreDuration'),
    exploreSubcategory: document.getElementById('exploreSubcategory'),
    exploreMessage: document.getElementById('exploreMessage'),
    exploreCategoryGrid: document.getElementById('exploreCategoryGrid'),
    exploreChallengeList: document.getElementById('exploreChallengeList'),
    facultyView: document.getElementById('facultyView'),

    readonlyBanner: document.getElementById('readonlyBanner'),
    readonlyText: document.getElementById('readonlyText'),
    exitReadonlyBtn: document.getElementById('exitReadonlyBtn'),
    progressOwnerLabel: document.getElementById('progressOwnerLabel'),

    completedCount: document.getElementById('completedCount'),
    totalDenomLabel: document.getElementById('totalDenomLabel'),
    percentPill: document.getElementById('percentPill'),
    progressTrack: document.getElementById('progressTrack'),
    barSolved: document.getElementById('barSolved'),
    barRevised: document.getElementById('barRevised'),
    currentStreakVal: document.getElementById('currentStreakVal'),
    streakHint: document.getElementById('streakHint'),
    longestStreakVal: document.getElementById('longestStreakVal'),
    solvedCountVal: document.getElementById('solvedCountVal'),
    revisedCountVal: document.getElementById('revisedCountVal'),
    pendingCountVal: document.getElementById('pendingCountVal'),

    gridSummaryText: document.getElementById('gridSummaryText'),
    dayGrid: document.getElementById('dayGrid'),
    searchInput: document.getElementById('searchInput'),
    jumpNextBtn: document.getElementById('jumpNextBtn'),
    editorDayBadge: document.getElementById('editorDayBadge'),
    editorTargetDate: document.getElementById('editorTargetDate'),
    editorStatusBadge: document.getElementById('editorStatusBadge'),
    prevDayBtn: document.getElementById('prevDayBtn'),
    nextDayBtn: document.getElementById('nextDayBtn'),
    dayForm: document.getElementById('dayForm'),
    statusGroup: document.getElementById('statusGroup'),
    problemNameInput: document.getElementById('problemNameInput'),
    topicTagInput: document.getElementById('topicTagInput'),
    topicQuickChips: document.getElementById('topicQuickChips'),
    subtopicInput: document.getElementById('subtopicInput'),
    learningTypeInput: document.getElementById('learningTypeInput'),
    tagsInput: document.getElementById('tagsInput'),
    tagQuickChips: document.getElementById('tagQuickChips'),
    solvedDateInput: document.getElementById('solvedDateInput'),
    notesInput: document.getElementById('notesInput'),
    editorActionsRow: document.getElementById('editorActionsRow'),
    saveDayBtn: document.getElementById('saveDayBtn'),
    resetDayBtn: document.getElementById('resetDayBtn'),
    lastUpdatedMeta: document.getElementById('lastUpdatedMeta'),

    topicsList: document.getElementById('topicsList'),
    topicCountMeta: document.getElementById('topicCountMeta'),
    tagsBreakdownList: document.getElementById('tagsBreakdownList'),
    tagCountMeta: document.getElementById('tagCountMeta'),

    leaderboardBody: document.getElementById('leaderboardBody'),
    refreshLeaderboardBtn: document.getElementById('refreshLeaderboardBtn'),
    lbPageInfo: document.getElementById('lbPageInfo'),
    lbPrevBtn: document.getElementById('lbPrevBtn'),
    lbNextBtn: document.getElementById('lbNextBtn'),
    leaderboardTitle: document.getElementById('leaderboardTitle'),
    leaderboardSubtitle: document.getElementById('leaderboardSubtitle'),
    adminLeaderboardFilters: document.getElementById('adminLeaderboardFilters'),
    adminLeaderboardDurationWrap: document.getElementById('adminLeaderboardDurationWrap'),
    adminLbCategory: document.getElementById('adminLbCategory'),
    adminLbDuration: document.getElementById('adminLbDuration'),

    facultyPaceHint: document.getElementById('facultyPaceHint'),
    refreshFacultyBtn: document.getElementById('refreshFacultyBtn'),
    exportCsvBtn: document.getElementById('exportCsvBtn'),
    openAddStudentBtn: document.getElementById('openAddStudentBtn'),
    facTotalCount: document.getElementById('facTotalCount'),
    facActiveCount: document.getElementById('facActiveCount'),
    facBehindCount: document.getElementById('facBehindCount'),
    facInactiveCount: document.getElementById('facInactiveCount'),
    facultySearchInput: document.getElementById('facultySearchInput'),
    facultyTableBody: document.getElementById('facultyTableBody'),
    facPageInfo: document.getElementById('facPageInfo'),
    facPrevBtn: document.getElementById('facPrevBtn'),
    facNextBtn: document.getElementById('facNextBtn'),

    addAdminEmailForm: document.getElementById('addAdminEmailForm'),
    newAdminEmailInput: document.getElementById('newAdminEmailInput'),
    adminEmailList: document.getElementById('adminEmailList'),

    addStudentModal: document.getElementById('addStudentModal'),
    closeAddStudentBtn: document.getElementById('closeAddStudentBtn'),
    cancelAddStudentBtn: document.getElementById('cancelAddStudentBtn'),
    addStudentForm: document.getElementById('addStudentForm'),
    facNewName: document.getElementById('facNewName'),
    facNewRollNo: document.getElementById('facNewRollNo'),
    facNewUsername: document.getElementById('facNewUsername'),
    facNewEmail: document.getElementById('facNewEmail'),
    facNewPassword: document.getElementById('facNewPassword'),
    addStudentError: document.getElementById('addStudentError'),
    submitAddStudentBtn: document.getElementById('submitAddStudentBtn'),

    customizeModal: document.getElementById('customizeModal'),
    closeCustomizeBtn: document.getElementById('closeCustomizeBtn'),
    cancelCustomizeBtn: document.getElementById('cancelCustomizeBtn'),
    customizeForm: document.getElementById('customizeForm'),
    prefCustomTitle: document.getElementById('prefCustomTitle'),
    prefStartDate: document.getElementById('prefStartDate'),
    prefTargetDays: document.getElementById('prefTargetDays'),
    customizeError: document.getElementById('customizeError'),
    saveCustomizeBtn: document.getElementById('saveCustomizeBtn'),

    settingsModal: document.getElementById('settingsModal'),
    closeSettingsBtn: document.getElementById('closeSettingsBtn'),
    cancelSettingsBtn: document.getElementById('cancelSettingsBtn'),
    settingsForm: document.getElementById('settingsForm'),
    settingTitle: document.getElementById('settingTitle'),
    settingSubtitle: document.getElementById('settingSubtitle'),
    settingStartDate: document.getElementById('settingStartDate'),

    resetLinkModal: document.getElementById('resetLinkModal'),
    closeResetLinkBtn: document.getElementById('closeResetLinkBtn'),
    doneResetLinkBtn: document.getElementById('doneResetLinkBtn'),
    resetLinkMeta: document.getElementById('resetLinkMeta'),
    resetLinkEmailStatus: document.getElementById('resetLinkEmailStatus'),
    resetLinkUrlInput: document.getElementById('resetLinkUrlInput'),
    copyResetLinkBtn: document.getElementById('copyResetLinkBtn'),

    toast: document.getElementById('toast'),
  };

  function parseTags(value) {
    return [...new Set(String(value || '').split(',').map((tag) => tag.trim().replace(/^#/, '').slice(0, 32)).filter(Boolean))].slice(0, 10);
  }

  function apiFetch(path, opts = {}) {
    return fetch(`${API_BASE}${path}`, {
      credentials: 'same-origin',
      ...opts,
    });
  }

  async function maybeOfferPasskey(platformAuth, alreadyHasPasskey) {
    if (!platformAuth || alreadyHasPasskey || !window.hatchable.auth.supportsPasskeys()) return;
    if (localStorage.getItem('challengehub_passkey_offer_declined') === '1') return;
    const accepted = window.confirm('Add a passkey to Evolvix? You can use your device fingerprint, face unlock, or screen lock for faster and phishing-resistant sign-in next time.');
    if (!accepted) {
      localStorage.setItem('challengehub_passkey_offer_declined', '1');
      return;
    }
    const saved = await window.hatchable.auth.registerPasskey({ name: 'Evolvix passkey' }).catch(() => null);
    if (!saved) localStorage.setItem('challengehub_passkey_offer_declined', '1');
  }

  function isFaculty() {
    return Boolean(state.currentUser && state.currentUser.role === 'faculty');
  }

  function isReadOnly() {
    return (
      state.viewingUser !== null &&
      (!state.currentUser || state.viewingUser.id !== state.currentUser.id)
    );
  }

  function activeProfile() {
    return state.viewingUser || state.currentUser;
  }

  function setSyncState(kind, label) {
    el.syncPill.className = `sync-pill ${kind}`;
    el.syncText.textContent = label;
  }

  function showToast(msg, isError = false) {
    el.toast.textContent = msg;
    el.toast.className = isError ? 'toast error' : 'toast';
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => {
      el.toast.classList.add('hidden');
    }, 3000);
  }

  function showGate(tab = 'signin') {
    state.currentUser = null;
    state.viewingUser = null;
    el.bootLoader.classList.add('hidden');
    el.appShell.classList.add('hidden');
    el.onboardingScreen.classList.add('hidden');
    el.authGateScreen.classList.remove('hidden');
    setGateTab(tab);
  }

  function setGateTab(tab) {
    const showMainTabs = tab === 'signin' || tab === 'signup';
    el.authMainTabs.classList.toggle('hidden', !showMainTabs);
    el.authLegacyLinkRow.classList.toggle('hidden', tab !== 'signin');

    el.gateTabSignIn.classList.toggle('active', tab === 'signin');
    el.gateTabSignUp.classList.toggle('active', tab === 'signup');

    el.gateLoginForm.classList.toggle('hidden', tab !== 'signin');
    el.gateSignUpForm.classList.toggle('hidden', tab !== 'signup');
    el.gateForgotForm.classList.toggle('hidden', tab !== 'forgot');
    el.gateResetForm.classList.toggle('hidden', tab !== 'reset');
    el.gateClaimForm.classList.toggle('hidden', tab !== 'claim');

    el.gateLoginError.classList.add('hidden');
    el.gateSignUpError.classList.add('hidden');
    el.gateForgotError.classList.add('hidden');
    el.gateForgotSuccess.classList.add('hidden');
    el.gateResetError.classList.add('hidden');
    el.gateResetSuccess.classList.add('hidden');
    el.gateClaimError.classList.add('hidden');
  }

  async function enterApp(user) {
    state.currentUser = user;
    state.viewingUser = null;
    el.bootLoader.classList.add('hidden');
    el.authGateScreen.classList.add('hidden');
    if (user.role !== 'faculty') {
      try {
        const onboardingRes = await apiFetch('/onboarding');
        if (!onboardingRes.ok) throw new Error('Could not verify your challenge setup.');
        const onboardingData = await onboardingRes.json();
        state.onboardingComplete = Boolean(onboardingData.completed);
        if (!state.onboardingComplete) {
          el.appShell.classList.add('hidden');
          el.onboardingScreen.classList.remove('hidden');
          return;
        }
      } catch (err) {
        console.error('Could not verify onboarding:', err);
        showGate('signin');
        return;
      }
    }
    el.onboardingScreen.classList.add('hidden');
    el.appShell.classList.remove('hidden');
    renderHeader();
    if (isFaculty()) {
      switchTab('faculty');
      await Promise.all([loadDaysForActiveProfile(), loadLeaderboard()]);
    } else {
      switchTab('tracker');
      await loadChallenges();
      await Promise.all([loadDaysForActiveProfile(), loadLeaderboard()]);
    }
  }

  function formatRelativeTime(iso) {
    if (!iso) return 'Never';
    const ms = Date.now() - new Date(iso).getTime();
    if (ms < 60 * 1000) return 'Just now';
    const mins = Math.floor(ms / 60000);
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    const days = Math.floor(hrs / 24);
    if (days < 14) return `${days}d ago`;
    return new Date(iso).toLocaleDateString();
  }

  function computeLocalStats(days) {
    let solved = 0;
    let revised = 0;
    let pending = 0;
    let longestStreak = 0;
    let running = 0;
    let lastCompletedDay = 0;
    const topicMap = new Map();
    const tagMap = new Map();

    for (const d of days) {
      const done = d.status === 'Solved' || d.status === 'Revised';
      if (d.status === 'Solved') solved++;
      else if (d.status === 'Revised') revised++;
      else pending++;

      if (done) {
        running++;
        lastCompletedDay = d.day_number;
        if (running > longestStreak) longestStreak = running;
        const topic = (d.topic_tag || '').trim() || 'Untagged';
        topicMap.set(topic, (topicMap.get(topic) || 0) + 1);
        for (const rawTag of Array.isArray(d.tags) ? d.tags : []) {
          const tag = String(rawTag).trim().replace(/^#/, '').slice(0, 32);
          if (tag) tagMap.set(tag, (tagMap.get(tag) || 0) + 1);
        }
      } else {
        running = 0;
      }
    }

    let currentStreak = 0;
    if (lastCompletedDay > 0) {
      for (let i = lastCompletedDay - 1; i >= 0; i--) {
        const st = days[i].status;
        if (st === 'Solved' || st === 'Revised') currentStreak++;
        else break;
      }
    }

    const completed = solved + revised;
    const percent = Number(((completed / TOTAL_DAYS) * 100).toFixed(1));
    const topicBreakdown = Array.from(topicMap.entries())
      .map(([topic, count]) => ({ topic, count }))
      .sort((a, b) => b.count - a.count || a.topic.localeCompare(b.topic));
    const tagBreakdown = Array.from(tagMap.entries())
      .map(([tag, count]) => ({ tag, count }))
      .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));

    return {
      totalDays: TOTAL_DAYS,
      solved,
      revised,
      pending,
      completed,
      percent,
      currentStreak,
      longestStreak,
      lastCompletedDay,
      topicBreakdown,
      tagBreakdown,
    };
  }

  function getActiveTotalDays() {
    const n = Number(state.activePrefs && state.activePrefs.target_days);
    return Number.isFinite(n) && n >= 1 ? Math.floor(n) : state.days.length || TOTAL_DAYS;
  }

  function formatTargetDate(dayNum) {
    const startStr =
      (state.activePrefs && state.activePrefs.start_date) ||
      state.settings.start_date ||
      '2026-12-19';
    const [y, m, d] = startStr.split('-').map(Number);
    if (!y || !m || !d) return '';
    const dt = new Date(Date.UTC(y, m - 1, d + (dayNum - 1)));
    return dt.toISOString().slice(0, 10);
  }

  function getInitial(name) {
    const clean = String(name || '?').trim();
    return clean ? clean[0].toUpperCase() : '?';
  }

  function renderHeader() {
    const customTitle =
      state.activePrefs && state.activePrefs.custom_title
        ? state.activePrefs.custom_title.trim()
        : '';
    el.challengeTitle.textContent =
      customTitle || state.settings.challenge_title || 'Your Challenge';
    el.challengeSubtitle.textContent =
      state.settings.subtitle || 'Make progress, one day at a time.';

    if (state.currentUser) {
      el.currentUserAvatar.textContent = getInitial(state.currentUser.name);
      el.currentUserName.textContent = state.currentUser.name;
      el.currentUserHandle.textContent = state.currentUser.roll_no
        ? `${state.currentUser.roll_no} · @${state.currentUser.username}`
        : `@${state.currentUser.username}`;
    }

    const fac = isFaculty();
    el.currentUserRoleBadge.classList.toggle('hidden', !fac);
    el.tabFacultyBtn.classList.toggle('hidden', !fac);
    el.settingsBtn.classList.toggle('hidden', !fac);
    el.customizeBtn.classList.toggle('hidden', true);
    el.challengeToolbar.classList.toggle('hidden', fac);
    el.badgeGalleryPanel.classList.toggle('hidden', fac);

    const ro = isReadOnly();
    el.readonlyBanner.classList.toggle('hidden', !ro);
    if (ro) {
      el.readonlyText.textContent = `Viewing ${state.viewingUser.name} (@${state.viewingUser.username})'s ${getActiveTotalDays()}-day progress in strict read-only mode.`;
      el.progressOwnerLabel.textContent = `${
        customTitle || `${state.viewingUser.name}'s Progress`
      } (Read-Only)`;
    } else if (state.currentUser) {
      el.progressOwnerLabel.textContent =
        customTitle || `${state.currentUser.name}'s Challenge Progress`;
    } else {
      el.progressOwnerLabel.textContent = 'Overall Challenge Progress';
    }
  }

  function switchTab(tabName) {
    if (tabName === 'faculty' && !isFaculty()) {
      showToast('Admin / Faculty access required.', true);
      return;
    }
    state.activeTab = tabName;
    el.tabTrackerBtn.classList.toggle('active', tabName === 'tracker');
    el.tabLeaderboardBtn.classList.toggle('active', tabName === 'leaderboard');
    el.tabExploreBtn.classList.toggle('active', tabName === 'explore');
    el.tabFacultyBtn.classList.toggle('active', tabName === 'faculty');

    el.trackerView.classList.toggle('hidden', tabName !== 'tracker');
    el.leaderboardView.classList.toggle('hidden', tabName !== 'leaderboard');
    el.exploreView.classList.toggle('hidden', tabName !== 'explore');
    el.facultyView.classList.toggle('hidden', tabName !== 'faculty');

    if (tabName === 'leaderboard') loadLeaderboard();
    if (tabName === 'explore') loadExplore();
    if (tabName === 'faculty') {
      loadFacultyStudents();
      loadAdminEmails();
    }
  }

  function renderStats(stats) {
    const total = getActiveTotalDays();
    const s = stats || computeLocalStats(state.days);
    el.completedCount.textContent = String(s.completed);
    el.totalDenomLabel.textContent = `/ ${total} days`;
    el.percentPill.textContent = `${s.percent}%`;
    el.progressTrack.setAttribute('aria-valuemax', String(total));
    el.progressTrack.setAttribute('aria-valuenow', String(s.completed));
    el.barSolved.style.width = `${(s.solved / Math.max(1, total)) * 100}%`;
    el.barRevised.style.width = `${(s.revised / Math.max(1, total)) * 100}%`;

    el.currentStreakVal.textContent = String(s.currentStreak);
    el.longestStreakVal.textContent = String(s.longestStreak);
    el.solvedCountVal.textContent = String(s.solved);
    el.revisedCountVal.textContent = String(s.revised);
    el.pendingCountVal.textContent = String(s.pending);

    if (s.currentStreak === 0) {
      el.streakHint.textContent = isReadOnly()
        ? 'No active streak yet'
        : 'Start your Day 1 streak today!';
    } else if (s.currentStreak < 7) {
      el.streakHint.textContent = `${7 - s.currentStreak} more day(s) to 1-week milestone`;
    } else if (s.currentStreak < 30) {
      el.streakHint.textContent = `Strong momentum — Day ${s.lastCompletedDay}/${total}`;
    } else {
      el.streakHint.textContent = 'Unstoppable consistency!';
    }

    renderTopicBreakdown(s.topicBreakdown);
    renderTagBreakdown(s.tagBreakdown || []);
  }

  function renderTagBreakdown(tagBreakdown) {
    if (!tagBreakdown || tagBreakdown.length === 0) {
      el.tagsBreakdownList.innerHTML = '<p class="empty-topics">Add tags to your learning sessions to see this breakdown.</p>';
      el.tagCountMeta.textContent = '0 tags logged';
      return;
    }
    const maxCount = Math.max(...tagBreakdown.map((item) => item.count), 1);
    el.tagCountMeta.textContent = `${tagBreakdown.length} tag${tagBreakdown.length === 1 ? '' : 's'} used`;
    el.tagsBreakdownList.innerHTML = '';
    for (const item of tagBreakdown) {
      const card = document.createElement('div');
      card.className = 'topic-bar-card';
      const top = document.createElement('div');
      top.className = 'topic-bar-top';
      const name = document.createElement('span');
      name.className = 'topic-bar-name';
      name.textContent = `#${item.tag}`;
      const count = document.createElement('span');
      count.className = 'topic-bar-count';
      count.textContent = String(item.count);
      top.append(name, count);
      const track = document.createElement('div');
      track.className = 'topic-bar-track';
      const fill = document.createElement('div');
      fill.className = 'topic-bar-fill';
      fill.style.width = `${Math.max(8, (item.count / maxCount) * 100)}%`;
      track.appendChild(fill);
      card.append(top, track);
      el.tagsBreakdownList.appendChild(card);
    }
  }

  function renderTopicBreakdown(topicBreakdown) {
    if (!topicBreakdown || topicBreakdown.length === 0) {
      el.topicsList.innerHTML =
        '<p class="empty-topics">Log problems with topic tags to see the breakdown here.</p>';
      el.topicCountMeta.textContent = '0 topics logged';
      return;
    }

    const maxCount = Math.max(...topicBreakdown.map((t) => t.count), 1);
    el.topicCountMeta.textContent = `${topicBreakdown.length} topic${
      topicBreakdown.length === 1 ? '' : 's'
    } practiced`;

    el.topicsList.innerHTML = '';
    for (const item of topicBreakdown) {
      const card = document.createElement('div');
      card.className = 'topic-bar-card';

      const top = document.createElement('div');
      top.className = 'topic-bar-top';

      const name = document.createElement('span');
      name.className = 'topic-bar-name';
      name.textContent = item.topic;

      const count = document.createElement('span');
      count.className = 'topic-bar-count';
      count.textContent = `${item.count}`;

      top.append(name, count);

      const track = document.createElement('div');
      track.className = 'topic-bar-track';

      const fill = document.createElement('div');
      fill.className = 'topic-bar-fill';
      fill.style.width = `${Math.max(8, (item.count / maxCount) * 100)}%`;

      track.appendChild(fill);
      card.append(top, track);
      el.topicsList.appendChild(card);
    }
  }

  function matchesFilterAndSearch(day) {
    if (state.activeFilter !== 'All' && day.status !== state.activeFilter) {
      return false;
    }
    const q = state.searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      String(day.day_number).includes(q) ||
      `day ${day.day_number}`.includes(q) ||
      (day.problem_name || '').toLowerCase().includes(q) ||
      (day.topic_tag || '').toLowerCase().includes(q) ||
      (day.subtopic || '').toLowerCase().includes(q) ||
      (Array.isArray(day.tags) ? day.tags.join(' ') : '').toLowerCase().includes(q)
    );
  }

  function renderGrid() {
    el.dayGrid.innerHTML = '';
    let visibleCount = 0;

    for (const day of state.days) {
      const match = matchesFilterAndSearch(day);
      if (match) visibleCount++;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `day-tile status-${day.status.toLowerCase()}`;
      if (day.day_number === state.selectedDay) btn.classList.add('selected');
      if (day.problem_name) btn.classList.add('has-problem');
      if (!match) btn.classList.add('dimmed');
      btn.setAttribute('role', 'gridcell');

      const num = document.createElement('span');
      num.textContent = String(day.day_number);

      const dot = document.createElement('span');
      dot.className = 'tile-mini-dot';

      const tooltip = document.createElement('span');
      tooltip.className = 'tile-tooltip';
      const labelTitle = day.problem_name
        ? `Day ${day.day_number}: ${day.problem_name}`
        : `Day ${day.day_number} · ${day.status}`;
      tooltip.textContent = day.topic_tag
        ? `${labelTitle} [${day.topic_tag}]`
        : labelTitle;

      btn.append(num, dot, tooltip);
      btn.addEventListener('click', () => selectDay(day.day_number));
      el.dayGrid.appendChild(btn);
    }

    el.gridSummaryText.textContent = `Showing ${visibleCount} of ${getActiveTotalDays()} days`;
  }

  function renderTopicChips() {
    const ro = isReadOnly();
    const current = (el.topicTagInput.value || '').trim().toLowerCase();
    const activeChallenge = state.challenges.find(item => Number(item.id) === Number(state.activeChallengeId));
    const suggestions = window.ChallengeHubTopicCatalog
      ? window.ChallengeHubTopicCatalog.get(activeChallenge?.category)
      : QUICK_TOPICS;
    el.topicQuickChips.innerHTML = '';
    for (const topic of suggestions) {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'topic-chip';
      chip.disabled = ro;
      if (topic.toLowerCase() === current) chip.classList.add('active');
      chip.textContent = topic;
      chip.addEventListener('click', () => {
        if (isReadOnly()) return;
        el.topicTagInput.value = topic;
        renderTopicChips();
      });
      el.topicQuickChips.appendChild(chip);
    }
  }

  function renderTagChips() {
    const suggestions = ['Practice', 'Revision', 'Difficult', 'Beginner', 'Important', 'Project', 'Theory', 'Interview'];
    const selected = parseTags(el.tagsInput.value).map((tag) => tag.toLowerCase());
    el.tagQuickChips.innerHTML = '';
    for (const tag of suggestions) {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'topic-chip';
      chip.disabled = isReadOnly();
      if (selected.includes(tag.toLowerCase())) chip.classList.add('active');
      chip.textContent = tag;
      chip.addEventListener('click', () => {
        if (isReadOnly()) return;
        const current = parseTags(el.tagsInput.value);
        const exists = current.some((item) => item.toLowerCase() === tag.toLowerCase());
        const next = exists ? current.filter((item) => item.toLowerCase() !== tag.toLowerCase()) : [...current, tag];
        el.tagsInput.value = next.slice(0, 10).join(', ');
        renderTagChips();
      });
      el.tagQuickChips.appendChild(chip);
    }
  }

  function updateEditorStatusUI(status) {
    const ro = isReadOnly();
    state.editorStatus = status;
    el.editorStatusBadge.textContent = status;
    el.editorStatusBadge.className = `status-pill-preview status-${status.toLowerCase()}`;
    el.statusGroup.querySelectorAll('.status-opt').forEach((b) => {
      b.classList.toggle('active', b.dataset.status === status);
      b.disabled = ro;
    });
  }

  function renderEditor() {
    const activeChallenge = state.challenges.find(item => Number(item.id) === Number(state.activeChallengeId));
    const ro = isReadOnly() || (!isFaculty() && Boolean(activeChallenge) && activeChallenge.status !== 'active');
    const day = state.days[state.selectedDay - 1];
    const padded = String(day.day_number).padStart(3, '0');
    el.editorDayBadge.textContent = `DAY ${padded}`;
    el.editorTargetDate.textContent = formatTargetDate(day.day_number);
    el.problemNameInput.value = day.problem_name || '';
    el.topicTagInput.value = day.topic_tag || '';
    el.subtopicInput.value = day.subtopic || '';
    el.learningTypeInput.value = day.learning_type || '';
    el.tagsInput.value = Array.isArray(day.tags) ? day.tags.join(', ') : '';
    el.solvedDateInput.value = day.solved_date || formatTargetDate(day.day_number);
    el.notesInput.value = day.notes || '';

    el.problemNameInput.disabled = ro;
    el.topicTagInput.disabled = ro;
    el.subtopicInput.disabled = ro;
    el.learningTypeInput.disabled = ro;
    el.tagsInput.disabled = ro;
    el.solvedDateInput.disabled = ro;
    el.notesInput.disabled = ro;
    el.editorActionsRow.classList.toggle('hidden', ro);

    updateEditorStatusUI(day.status || 'Pending');
    renderTopicChips();
    renderTagChips();

    if (day.updated_at) {
      const dt = new Date(day.updated_at);
      el.lastUpdatedMeta.textContent = ro
        ? `Logged on ${dt.toLocaleDateString()} (read-only)`
        : `Last saved ${dt.toLocaleString()}`;
    } else {
      el.lastUpdatedMeta.textContent = ro
        ? 'Not logged yet (read-only)'
        : 'Not logged yet';
    }

    el.prevDayBtn.disabled = state.selectedDay <= 1;
    el.nextDayBtn.disabled = state.selectedDay >= getActiveTotalDays();
  }

  function selectDay(dayNum) {
    if (dayNum < 1 || dayNum > getActiveTotalDays()) return;
    state.selectedDay = dayNum;
    renderGrid();
    renderEditor();
  }

  function renderLeaderboard() {
    el.communityCountBadge.textContent = String(state.lbTotal || state.leaderboard.length);
    el.lbPageInfo.textContent = `Page ${state.lbPage} of ${state.lbTotalPages} (${state.lbTotal} students)`;
    el.lbPrevBtn.disabled = state.lbPage <= 1;
    el.lbNextBtn.disabled = state.lbPage >= state.lbTotalPages;

    if (state.leaderboard.length === 0) {
      const isPrivate = !isFaculty() && state.currentUser &&
        state.currentUser.primary_category === 'Personal / Custom Goals (Private)';
      const emptyMessage = isPrivate
        ? 'Your personal goals are private. They are not included in public leaderboards.'
        : 'No participants in this category and duration yet.';
      el.leaderboardBody.innerHTML =
        '<tr><td colspan="6" class="empty-topics" style="padding: 20px; text-align: center;"></td></tr>';
      el.leaderboardBody.querySelector('td').textContent = emptyMessage;
      return;
    }

    el.leaderboardBody.innerHTML = '';
    state.leaderboard.forEach((entry, idx) => {
      const tr = document.createElement('tr');
      const isMe = state.currentUser && entry.user.id === state.currentUser.id;
      tr.className = isMe ? 'lb-row is-me' : 'lb-row';

      const rankNum = entry.rank || (state.lbPage - 1) * 25 + idx + 1;
      const rankTd = document.createElement('td');
      rankTd.className = 'col-rank';
      rankTd.textContent =
        rankNum === 1 ? '🥇 1' : rankNum === 2 ? '🥈 2' : rankNum === 3 ? '🥉 3' : `#${rankNum}`;

      const userTd = document.createElement('td');
      const userCell = document.createElement('div');
      userCell.className = 'lb-user-cell';
      const avatar = document.createElement('div');
      avatar.className = 'lb-avatar';
      avatar.textContent = getInitial(entry.user.name);
      const info = document.createElement('div');
      const nameDiv = document.createElement('div');
      nameDiv.className = 'lb-name';
      nameDiv.textContent = entry.user.name;
      if (isMe) {
        const tag = document.createElement('span');
        tag.className = 'me-tag';
        tag.textContent = 'You';
        nameDiv.appendChild(tag);
      }
      const handleDiv = document.createElement('div');
      handleDiv.className = 'lb-handle';
      handleDiv.textContent = entry.user.roll_no
        ? `${entry.user.roll_no} · @${entry.user.username}`
        : `@${entry.user.username}`;
      info.append(nameDiv, handleDiv);
      userCell.append(avatar, info);
      userTd.appendChild(userCell);

      const solvedTd = document.createElement('td');
      solvedTd.className = 'lb-mono';
      solvedTd.textContent = `${entry.completed} / ${entry.targetDays || TOTAL_DAYS}`;

      const progTd = document.createElement('td');
      const progWrap = document.createElement('div');
      progWrap.className = 'lb-progress-wrap';
      const miniTrack = document.createElement('div');
      miniTrack.className = 'lb-mini-track';
      const miniFill = document.createElement('div');
      miniFill.className = 'lb-mini-fill';
      miniFill.style.width = `${Math.max(entry.percent > 0 ? 4 : 0, entry.percent)}%`;
      miniTrack.appendChild(miniFill);
      const pct = document.createElement('span');
      pct.className = 'lb-mono';
      pct.textContent = `${entry.percent}%`;
      progWrap.append(miniTrack, pct);
      progTd.appendChild(progWrap);

      const streakTd = document.createElement('td');
      streakTd.className = 'lb-mono';
      streakTd.textContent = `🔥 ${entry.currentStreak}d`;

      const actionTd = document.createElement('td');
      actionTd.className = 'col-action';
      const viewBtn = document.createElement('button');
      viewBtn.type = 'button';
      viewBtn.className = 'btn btn-ghost btn-sm';
      viewBtn.textContent = isMe ? 'Open' : 'View →';
      actionTd.appendChild(viewBtn);

      tr.append(rankTd, userTd, solvedTd, progTd, streakTd, actionTd);
      tr.addEventListener('click', () => {
        if (!isFaculty() && !isMe) {
          showToast('Detailed daily logs are private. The leaderboard only shares ranking stats.');
          return;
        }
        state.viewingUser = isMe ? null : entry.user;
        switchTab('tracker');
        loadDaysForActiveProfile();
      });

      el.leaderboardBody.appendChild(tr);
    });
  }

  function renderFacultyDashboard() {
    const filtered = state.facultyStudents;
    const k = state.facKpis || { total: 0, active: 0, behind: 0, inactive: 0 };

    el.facTotalCount.textContent = String(k.total);
    el.facActiveCount.textContent = String(k.active);
    el.facBehindCount.textContent = String(k.behind);
    el.facInactiveCount.textContent = String(k.inactive);
    el.facultyPaceHint.textContent = `Expected pace: Day ${state.facultyExpectedDays} / ${TOTAL_DAYS} · Students only (admins hidden from leaderboard).`;
    el.facPageInfo.textContent = `Page ${state.facPage} of ${state.facTotalPages} (${state.facTotal} matching)`;
    el.facPrevBtn.disabled = state.facPage <= 1;
    el.facNextBtn.disabled = state.facPage >= state.facTotalPages;

    if (filtered.length === 0) {
      el.facultyTableBody.innerHTML =
        '<tr><td colspan="8" class="empty-topics" style="padding: 20px; text-align: center;">No matching students found.</td></tr>';
      return;
    }

    el.facultyTableBody.innerHTML = '';
    for (const s of filtered) {
      const tr = document.createElement('tr');

      const nameTd = document.createElement('td');
      nameWrapName(nameTd, s.user.name, s.user.email);

      const idTd = document.createElement('td');
      idTd.className = 'lb-handle';
      idTd.textContent = s.user.roll_no
        ? `${s.user.roll_no} / @${s.user.username}`
        : `— / @${s.user.username}`;

      const countsTd = document.createElement('td');
      countsTd.className = 'lb-mono';
      countsTd.textContent = `${s.solved} / ${s.revised} / ${s.pending}`;

      const pctTd = document.createElement('td');
      pctTd.className = 'lb-mono';
      pctTd.textContent = `${s.percent}% (${s.completed}/111)`;

      const streakTd = document.createElement('td');
      streakTd.className = 'lb-mono';
      streakTd.textContent = `🔥 ${s.currentStreak}d`;

      const activeTd = document.createElement('td');
      activeTd.className = 'muted-text';
      activeTd.textContent = formatRelativeTime(s.user.last_active_at);

      const statusTd = document.createElement('td');
      const badge = document.createElement('span');
      const cls =
        s.activityStatus === 'Active'
          ? 'active'
          : s.activityStatus === 'Behind Schedule'
            ? 'behind'
            : 'inactive';
      badge.className = `activity-badge ${cls}`;
      badge.textContent = s.activityStatus;
      statusTd.appendChild(badge);

      const actionsTd = document.createElement('td');
      actionsTd.className = 'col-fac-actions';
      const actionWrap = document.createElement('div');
      actionWrap.className = 'fac-row-actions';

      const viewBtn = document.createElement('button');
      viewBtn.type = 'button';
      viewBtn.className = 'btn btn-ghost btn-sm';
      viewBtn.textContent = 'View';
      viewBtn.addEventListener('click', () => {
        state.viewingUser = s.user;
        switchTab('tracker');
        loadDaysForActiveProfile();
      });

      const resetBtn = document.createElement('button');
      resetBtn.type = 'button';
      resetBtn.className = 'btn btn-ghost btn-sm';
      resetBtn.textContent = 'Reset Link';
      resetBtn.title = `Issue 30-min password reset link for ${s.user.name}`;
      resetBtn.addEventListener('click', () => handleIssueResetLink(s.user));

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'btn btn-danger-ghost btn-sm';
      delBtn.textContent = 'Remove';
      delBtn.addEventListener('click', () => handleRemoveStudent(s.user));

      actionWrap.append(viewBtn, resetBtn, delBtn);
      actionsTd.appendChild(actionWrap);
      tr.append(nameTd, idTd, countsTd, pctTd, streakTd, activeTd, statusTd, actionsTd);
      el.facultyTableBody.appendChild(tr);
    }
  }

  function nameWrapName(td, name, email) {
    const n = document.createElement('div');
    n.className = 'lb-name';
    n.textContent = name;
    td.appendChild(n);
    if (email) {
      const e = document.createElement('div');
      e.className = 'lb-handle';
      e.textContent = email;
      td.appendChild(e);
    }
  }

  function renderAdminEmails() {
    el.adminEmailList.innerHTML = '';
    if (state.adminEmails.length === 0) {
      el.adminEmailList.innerHTML =
        '<p class="empty-topics">No admin emails configured yet. Add your email above.</p>';
      return;
    }

    for (const row of state.adminEmails) {
      const chip = document.createElement('span');
      chip.className = 'admin-email-chip';
      const txt = document.createElement('span');
      txt.textContent = row.email;
      chip.appendChild(txt);

      const isSelf =
        state.currentUser &&
        state.currentUser.email &&
        state.currentUser.email.toLowerCase() === row.email.toLowerCase();
      if (!isSelf) {
        const rm = document.createElement('button');
        rm.type = 'button';
        rm.className = 'chip-remove-btn';
        rm.title = `Remove ${row.email}`;
        rm.textContent = '×';
        rm.addEventListener('click', () => removeAdminEmail(row.email));
        chip.appendChild(rm);
      }
      el.adminEmailList.appendChild(chip);
    }
  }

  const exploreCategories = [
    'Programming & DSA', 'Web Development', 'AI & Machine Learning', 'Cybersecurity',
    'Mathematics', 'Reading & Learning', 'Writing & Journaling', 'Communication & English',
    'Language Learning', 'Art & Drawing', 'Music & Instruments',
    'Video Editing & Content Creation', 'Fitness & Exercise', 'Yoga & Mindfulness',
    'Productivity & Time Management', 'Business & Entrepreneurship', 'Personal Finance',
    'Critical Thinking & Problem Solving', 'Science & Research', 'Personal Development'
  ];

  const exploreDurations = [3, 7, 14, 21, 30, 45, 60, 75, 90, 100, 111, 120, 150, 180, 200, 240, 270, 300, 330, 365];
  if (el.adminLbCategory) {
    el.adminLbCategory.replaceChildren();
    const allCategoriesOption = document.createElement('option');
    allCategoriesOption.value = 'all';
    allCategoriesOption.textContent = 'All public categories';
    el.adminLbCategory.appendChild(allCategoriesOption);
    exploreCategories.forEach(value => {
      const option = document.createElement('option');
      option.value = value;
      option.textContent = value;
      el.adminLbCategory.appendChild(option);
    });
  }
  if (el.adminLbDuration) {
    el.adminLbDuration.replaceChildren();
    const allDurationsOption = document.createElement('option');
    allDurationsOption.value = 'all';
    allDurationsOption.textContent = 'All durations';
    el.adminLbDuration.appendChild(allDurationsOption);
    exploreDurations.forEach(value => {
      const option = document.createElement('option');
      option.value = String(value);
      option.textContent = `${value} days`;
      el.adminLbDuration.appendChild(option);
    });
  }

  async function loadExplore() {
    const category = el.exploreCategory.value || 'all';
    const duration = el.exploreDuration.value || 'all';
    const subcategory = el.exploreSubcategory.value || '';
    el.exploreMessage.textContent = 'Loading public challenges…';
    el.exploreCategoryGrid.replaceChildren();
    el.exploreChallengeList.replaceChildren();
    const params = new URLSearchParams({ category, duration });
    if (subcategory) params.set('subcategory', subcategory);
    try {
      const response = await apiFetch(`/explore?${params.toString()}`);
      if (response.status === 401) return showGate('signin');
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not load Explore.');
      if (el.exploreCategory.options.length === 1) {
        exploreCategories.forEach(value => {
          const option = document.createElement('option');
          option.value = value;
          option.textContent = value;
          el.exploreCategory.appendChild(option);
        });
      }
      const durationChoices = [...new Set([...exploreDurations, ...(data.availableDurations || [])])].sort((a, b) => a - b);
      el.exploreDuration.replaceChildren();
      const allDurationOption = document.createElement('option');
      allDurationOption.value = 'all';
      allDurationOption.textContent = 'All Durations · Discovery';
      el.exploreDuration.appendChild(allDurationOption);
      durationChoices.forEach(value => {
        const option = document.createElement('option');
        option.value = String(value);
        option.textContent = `${value} days`;
        el.exploreDuration.appendChild(option);
      });
      el.exploreDuration.value = duration;
      el.exploreSubcategory.replaceChildren();
      const allOption = document.createElement('option');
      allOption.value = '';
      allOption.textContent = 'All subcategories';
      el.exploreSubcategory.appendChild(allOption);
      (data.subcategories || []).forEach(item => {
        const option = document.createElement('option');
        option.value = item.name;
        option.textContent = `${item.name} · ${item.participants}`;
        el.exploreSubcategory.appendChild(option);
      });
      el.exploreSubcategory.value = subcategory;
      el.exploreCategoryGrid.classList.toggle('hidden', category !== 'all');
      if (category === 'all') {
        el.exploreMessage.textContent = data.message || 'Choose a category to explore public goals.';
        (data.categories || []).forEach(item => {
          const card = document.createElement('button');
          card.type = 'button';
          card.className = 'explore-category-card';
          const name = document.createElement('strong');
          name.textContent = item.category;
          const count = document.createElement('span');
          count.textContent = `${item.publicParticipants} public participant${item.publicParticipants === 1 ? '' : 's'}`;
          card.append(name, count);
          card.addEventListener('click', () => {
            el.exploreCategory.value = item.category;
            el.exploreDuration.value = 'all';
            el.exploreSubcategory.value = '';
            loadExplore();
          });
          el.exploreCategoryGrid.appendChild(card);
        });
        return;
      }
      const isRanked = duration !== 'all';
      el.exploreMessage.textContent = data.message || (isRanked
        ? `Public ${category} participants · ${duration}-day leaderboard`
        : `Discovery view for ${category}. Choose a duration to see a fair competitive ranking.`);
      (data.challenges || []).forEach(item => {
        const card = document.createElement('article');
        card.className = 'explore-challenge-card';
        const top = document.createElement('div');
        top.className = 'explore-challenge-top';
        const rank = document.createElement('span');
        rank.className = 'explore-rank';
        rank.textContent = isRanked ? `#${item.rank}` : 'DISCOVERY';
        const durationLabel = document.createElement('span');
        durationLabel.className = 'explore-duration';
        durationLabel.textContent = `${item.targetDays} days`;
        top.append(rank, durationLabel);
        const title = document.createElement('h3');
        title.textContent = item.challengeName;
        const person = document.createElement('p');
        person.className = 'muted-text';
        person.textContent = `${item.participant.name} · @${item.participant.username}`;
        const sub = document.createElement('p');
        sub.className = 'explore-subcategory';
        sub.textContent = item.subcategory || 'General category';
        const progress = document.createElement('div');
        progress.className = 'explore-progress-track';
        const fill = document.createElement('span');
        fill.style.width = `${item.percent}%`;
        progress.appendChild(fill);
        const meta = document.createElement('div');
        meta.className = 'explore-progress-meta';
        meta.textContent = `${item.completed}/${item.targetDays} completed · ${item.percent}%`;
        card.append(top, title, person, sub, progress, meta);
        el.exploreChallengeList.appendChild(card);
      });
      if (!data.challenges?.length) {
        const empty = document.createElement('p');
        empty.className = 'empty-topics';
        empty.textContent = 'No public challenges match these filters yet. Try another duration or subcategory.';
        el.exploreChallengeList.appendChild(empty);
      }
    } catch (error) {
      el.exploreMessage.textContent = error.message || 'Explore could not be loaded.';
    }
  }

  async function loadLeaderboard(page = state.lbPage) {
    try {
      if (isFaculty()) {
        el.leaderboardTitle.textContent = 'All Category Leaderboards';
        el.leaderboardSubtitle.textContent = 'Admin overview · filter by category and challenge duration.';
        el.adminLeaderboardFilters.classList.remove('hidden');
        el.adminLeaderboardDurationWrap.classList.remove('hidden');
      } else {
        const selectedChallenge = state.challenges.find(item => Number(item.id) === Number(state.activeChallengeId));
        const privateCategory = selectedChallenge && (selectedChallenge.category === 'Personal Goals & Habits' || selectedChallenge.visibility === 'private' && !selectedChallenge.category);
        const categoryName = selectedChallenge?.category || state.currentUser?.primary_category || 'Your Category';
        el.leaderboardTitle.textContent = privateCategory ? 'Personal Tracking' : categoryName + ' Leaderboard';
        el.leaderboardSubtitle.textContent = privateCategory ? 'Your personal goals stay private. You can still explore public communities.' : 'Only public participants in the same category and challenge duration appear here.';
        el.adminLeaderboardFilters.classList.add('hidden');
        el.adminLeaderboardDurationWrap.classList.add('hidden');
      }
      const targetPage = Math.max(1, Number(page) || 1);
      const params = new URLSearchParams({ page: String(targetPage), limit: '25' });
      if (isFaculty()) {
        params.set('category', el.adminLbCategory.value || 'all');
        params.set('duration', el.adminLbDuration.value || 'all');
      } else if (state.activeChallengeId) {
        params.set('challenge_id', String(state.activeChallengeId));
      }
      const res = await apiFetch(`/leaderboard?${params.toString()}`);
      if (res.status === 401) return showGate('signin');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      state.leaderboard = data.leaderboard || [];
      if (data.message && !isFaculty()) el.leaderboardSubtitle.textContent = data.message;
      if (data.cohort && isFaculty()) {
        const selectedCategory = data.cohort.category === 'all' ? 'All public categories' : data.cohort.category;
        const selectedDuration = data.cohort.duration === 'all' ? 'All durations' : `${data.cohort.duration}-day challenge`;
        el.leaderboardSubtitle.textContent = `${selectedCategory} · ${selectedDuration}`;
      }
      if (data.cohort && !isFaculty() && !data.message) {
        el.leaderboardSubtitle.textContent = data.cohort.duration
          ? `Category: ${data.cohort.category} · ${data.cohort.duration}-day challenge`
          : 'Your custom goals remain private.';
      }
      if (data.pagination) {
        state.lbPage = data.pagination.page;
        state.lbTotalPages = data.pagination.totalPages;
        state.lbTotal = data.pagination.total;
      } else {
        state.lbPage = targetPage;
        state.lbTotalPages = 1;
        state.lbTotal = state.leaderboard.length;
      }
      renderLeaderboard();
    } catch (err) {
      showToast('Could not load leaderboard.', true);
    }
  }

  async function loadFacultyStudents(page = state.facPage) {
    if (!isFaculty()) return;
    try {
      const targetPage = Math.max(1, Number(page) || 1);
      const qs = new URLSearchParams({
        page: String(targetPage),
        limit: '25',
        filter: state.facultyFilter || 'All',
      });
      if (state.facultySearch.trim()) {
        qs.set('q', state.facultySearch.trim());
      }
      const res = await apiFetch(`/faculty/students?${qs.toString()}`);
      if (res.status === 401) return showGate('signin');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
      state.facultyStudents = data.students || [];
      state.facultyExpectedDays = data.expectedDays || 1;
      if (data.kpis) state.facKpis = data.kpis;
      if (data.pagination) {
        state.facPage = data.pagination.page;
        state.facTotalPages = data.pagination.totalPages;
        state.facTotal = data.pagination.total;
      }
      renderFacultyDashboard();
    } catch (err) {
      showToast(err.message || 'Could not load faculty dashboard.', true);
    }
  }

  async function loadAdminEmails() {
    if (!isFaculty()) return;
    try {
      const res = await apiFetch('/faculty/admins');
      if (!res.ok) return;
      const data = await res.json();
      state.adminEmails = data.admins || [];
      renderAdminEmails();
    } catch (_) {}
  }

  async function addAdminEmail(e) {
    e.preventDefault();
    const email = el.newAdminEmailInput.value.trim();
    if (!email) return;
    try {
      const res = await apiFetch('/faculty/admins', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
      state.adminEmails = data.admins || [];
      el.newAdminEmailInput.value = '';
      renderAdminEmails();
      showToast(`Added ${email} to admin allowlist.`);
    } catch (err) {
      showToast(err.message || 'Could not add admin email.', true);
    }
  }

  async function removeAdminEmail(email) {
    try {
      const res = await apiFetch('/faculty/admins', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
      state.adminEmails = data.admins || [];
      renderAdminEmails();
      showToast(`Removed ${email} from admin allowlist.`);
    } catch (err) {
      showToast(err.message || 'Could not remove admin email.', true);
    }
  }

  async function handleIssueResetLink(user) {
    try {
      const res = await apiFetch('/faculty/reset-link', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: user.id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);

      el.resetLinkMeta.textContent = `Issued for ${user.name} (@${user.username})${
        user.email ? ` · ${user.email}` : ''
      }. Valid for ${data.expiresInMinutes || 30} minutes.`;
      el.resetLinkUrlInput.value = data.resetUrl || '';

      if (data.emailSent) {
        el.resetLinkEmailStatus.textContent = `Reset link emailed to ${user.email}. You can also copy it below.`;
        el.resetLinkEmailStatus.classList.remove('hidden');
      } else {
        el.resetLinkEmailStatus.classList.add('hidden');
      }

      el.resetLinkModal.classList.remove('hidden');
      showToast(`Reset link generated for ${user.name}.`);
    } catch (err) {
      showToast(err.message || 'Could not issue reset link.', true);
    }
  }

  async function handleRemoveStudent(user) {
    const confirmed = window.confirm(
      `Remove ${user.name} (@${user.username}) from the database? This will permanently delete their linked progress rows.`
    );
    if (!confirmed) return;

    try {
      const res = await apiFetch(`/faculty/students/${user.id}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
      showToast(`Removed ${user.name} and all linked progress.`);
      await Promise.all([loadFacultyStudents(), loadLeaderboard()]);
    } catch (err) {
      showToast(err.message || 'Failed to remove student.', true);
    }
  }

  async function handleAddStudent(e) {
    e.preventDefault();
    el.addStudentError.classList.add('hidden');
    el.submitAddStudentBtn.disabled = true;

    const payload = {
      name: el.facNewName.value.trim(),
      roll_no: el.facNewRollNo.value.trim(),
      username: el.facNewUsername.value.trim(),
      email: el.facNewEmail.value.trim(),
      password: el.facNewPassword.value,
    };

    try {
      const res = await apiFetch('/faculty/students', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
      el.addStudentForm.reset();
      el.addStudentModal.classList.add('hidden');
      showToast(`Added student ${data.user.name} (@${data.user.username})`);
      await Promise.all([loadFacultyStudents(), loadLeaderboard()]);
    } catch (err) {
      el.addStudentError.textContent = err.message;
      el.addStudentError.classList.remove('hidden');
    } finally {
      el.submitAddStudentBtn.disabled = false;
    }
  }

  async function exportClassCsv() {
    if (!isFaculty()) return;
    const esc = (v) => {
      const str = String(v === null || v === undefined ? '' : v);
      return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
    };

    const headers = [
      'Name',
      'Email',
      'Roll No',
      'Username',
      'Solved',
      'Revised',
      'Pending',
      'Completed',
      'Completion %',
      'Current Streak (days)',
      'Longest Streak (days)',
      'Status',
      'Last Active (ISO)',
    ];

    el.exportCsvBtn.disabled = true;
    const originalLabel = el.exportCsvBtn.textContent;
    const csvChunks = [headers.join(',') + '\n'];
    let totalExported = 0;

    try {
      let page = 1;
      let totalPages = 1;
      const chunkSize = 100;

      do {
        el.exportCsvBtn.textContent = `Exporting p.${page}/${totalPages}...`;
        const qs = new URLSearchParams({
          page: String(page),
          limit: String(chunkSize),
          filter: state.facultyFilter || 'All',
        });
        if (state.facultySearch.trim()) {
          qs.set('q', state.facultySearch.trim());
        }

        const res = await apiFetch(`/faculty/students?${qs.toString()}`);
        if (res.status === 401) {
          showGate('signin');
          return;
        }
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);

        const rows = data.students || [];
        if (rows.length > 0) {
          const lines = rows.map((s) =>
            [
              s.user.name,
              s.user.email || '',
              s.user.roll_no || '',
              s.user.username,
              s.solved,
              s.revised,
              s.pending,
              s.completed,
              s.percent,
              s.currentStreak,
              s.longestStreak,
              s.activityStatus,
              s.user.last_active_at || '',
            ]
              .map(esc)
              .join(',')
          );
          csvChunks.push(lines.join('\n') + '\n');
          totalExported += rows.length;
        }

        totalPages =
          (data.pagination && Number(data.pagination.totalPages)) || 1;
        page += 1;

        // Yield to event loop between chunks so UI/sessions remain responsive
        if (page <= totalPages) {
          await new Promise((resolve) => setTimeout(resolve, 0));
        }
      } while (page <= totalPages);

      if (totalExported === 0) {
        showToast('No student data to export.', true);
        return;
      }

      const blob = new Blob(csvChunks, { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `challenge-platform-report-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast(`Exported ${totalExported} student record(s) to CSV.`);
    } catch (err) {
      showToast(err.message || 'CSV export failed.', true);
    } finally {
      el.exportCsvBtn.disabled = false;
      el.exportCsvBtn.textContent = originalLabel;
    }
  }

  const streakMilestones = [
    [3, 'The First Spark', '🌱'], [7, 'The First Flame', '🔥'],
    [9, 'Momentum Maker', '⚡'], [11, 'Double Digit Dominator', '🎯'],
    [15, 'The Determined', '💎'], [21, 'Habit Architect', '🏅'],
    [30, 'The Monthly Champion', '🥉'], [45, 'The Relentless', '🏆'],
    [60, 'The Unstoppable', '🚀'], [75, 'The Iron Will', '👑'],
    [90, 'The Legendary', '🌟'], [100, 'The Century Club', '💯'],
    [111, 'The 111 Club', '🏆'], [150, 'The Elite', '💠'],
    [180, 'The Half-Year Hero', '🛡️'], [200, 'Beyond Limits', '🌠'],
    [270, 'The Grandmaster', '🏆'], [300, 'The Immortal Streak', '👑'],
    [365, 'The Year Legend', '🏆']
  ];

  function renderBadgeGallery() {
    if (!el.badgeGallery) return;
    const earned = new Map((state.challengeBadges || []).map(badge => [Number(badge.milestone_days), badge]));
    const stats = state.activeStats || computeLocalStats(state.days);
    const activeChallenge = state.challenges.find(item => Number(item.id) === Number(state.activeChallengeId));
    const targetDays = Math.max(1, Number(activeChallenge?.target_days || state.days.length || 111));
    const availableMilestones = streakMilestones.filter(([days]) => days <= targetDays);
    const challengeComplete = Number(stats.completed || 0) >= targetDays;
    const unlockedMilestones = availableMilestones.filter(([days]) => earned.has(days)).length;
    el.badgeProgressLabel.textContent = `${unlockedMilestones + (challengeComplete ? 1 : 0)} of ${availableMilestones.length + 1} achievements unlocked`;
    el.badgeGallery.replaceChildren();
    availableMilestones.forEach(([days, name, icon]) => {
      const badge = earned.get(days);
      const item = document.createElement('div');
      item.className = `badge-tile${badge ? ' earned' : ' locked'}`;
      const symbol = document.createElement('span');
      symbol.className = 'badge-tile-icon';
      symbol.textContent = badge ? icon : '🔒';
      const title = document.createElement('strong');
      title.textContent = name;
      const requirement = document.createElement('small');
      requirement.textContent = badge ? `Unlocked · ${new Date(badge.earned_at).toLocaleDateString()}` : `${days}-day continuous streak`;
      item.append(symbol, title, requirement);
      el.badgeGallery.appendChild(item);
    });
    const completion = document.createElement('div');
    completion.className = `badge-tile${challengeComplete ? ' earned' : ' locked'}`;
    const completionIcon = document.createElement('span');
    completionIcon.className = 'badge-tile-icon';
    completionIcon.textContent = challengeComplete ? '🏆' : '🔒';
    const completionTitle = document.createElement('strong');
    completionTitle.textContent = 'The Grand Completion';
    const completionRequirement = document.createElement('small');
    completionRequirement.textContent = challengeComplete
      ? `All ${targetDays} challenge days completed`
      : `${Math.max(0, targetDays - Number(stats.completed || 0))} more completed day(s) to finish`;
    completion.append(completionIcon, completionTitle, completionRequirement);
    el.badgeGallery.appendChild(completion);
    const next = availableMilestones.find(([days]) => !earned.has(days));
    if (next) {
      const remaining = Math.max(0, next[0] - stats.currentStreak);
      el.nextBadgeHint.textContent = `Next milestone: ${next[1]} at ${next[0]} days — ${remaining} more consecutive day${remaining === 1 ? '' : 's'} to go.`;
    } else if (!challengeComplete) {
      el.nextBadgeHint.textContent = `Your streak collection is complete for this challenge. Finish ${Math.max(0, targetDays - Number(stats.completed || 0))} more challenge day(s) to earn The Grand Completion.`;
    } else {
      el.nextBadgeHint.textContent = `Challenge complete! You finished all ${targetDays} days and unlocked The Grand Completion.`;
    }
  }

  function celebrateBadge(badge) {
    const milestone = Number(badge.milestone_days);
    const next = streakMilestones.find(([days]) => days > milestone);
    const messages = {
      3: 'Three days in a row. You have moved from intention to action. Keep protecting this small promise.',
      7: 'A full week of showing up. You are proving that consistency can outlast the first burst of motivation.',
      9: 'Momentum is building. You did not wait for perfect conditions; you kept moving.',
      11: 'Double digits. Your effort is becoming a pattern, not a one-time event.',
      15: 'Fifteen consecutive days. Quiet discipline is doing its work. Keep going.',
      21: 'Three weeks of consistency. You are building a system that makes progress repeatable.',
      30: 'Thirty days. A whole month of effort, decisions, and follow-through. That deserves to be celebrated.',
      45: 'Forty-five days of persistence. A difficult day did not get to define your direction.',
      60: 'Sixty consecutive days. You have built serious momentum. The next milestone is waiting.',
      75: 'Seventy-five days. Your commitment has carried you far beyond the starting line.',
      90: 'Ninety days of consistency. This is the result of showing up when it mattered.',
      100: 'One hundred consecutive days. A remarkable milestone earned one day at a time.',
      111: 'The 111 Club. You kept your promise for 111 consecutive days. That is a story worth remembering.',
      150: 'One hundred and fifty days. You have turned persistence into a defining strength.',
      180: 'Half a year of consecutive effort. A huge achievement, built from ordinary days done well.',
      200: 'Two hundred days. You have crossed a milestone most people only talk about.',
      270: 'Nine months of consistency. You are operating at an exceptional level of commitment.',
      300: 'Three hundred consecutive days. Your discipline has become a powerful part of your routine.',
      365: 'A full year. Three hundred and sixty-five consecutive days of showing up. This is a legendary achievement.'
    };
    el.badgeCelebrationTitle.textContent = `${badge.badge_name || 'Milestone unlocked'} ${streakMilestones.find(item => item[0] === milestone)?.[2] || '🏆'}`;
    el.badgeCelebrationMessage.textContent = messages[milestone] || 'You earned this milestone through consistent effort. Take a moment to recognise the work behind it.';
    el.badgeCelebrationNext.textContent = next ? `Next target: ${next[1]} — ${next[0]} consecutive days. Your next chapter starts with the very next day.` : 'You have unlocked every milestone in this collection.';
    const currentStreak = Number(state.activeStats?.currentStreak || milestone);
    const progress = next ? Math.max(0, Math.min(100, ((currentStreak - milestone) / (next[0] - milestone)) * 100)) : 100;
    el.badgeCelebrationProgressFill.style.width = `${progress}%`;
    el.badgeCelebration.classList.remove('hidden');
    if (el.badgeSoundToggle.checked) {
      try {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (AudioContextClass) {
          const audio = new AudioContextClass();
          [660, 880, 1100].forEach((frequency, index) => {
            const oscillator = audio.createOscillator();
            const gain = audio.createGain();
            oscillator.type = 'sine';
            oscillator.frequency.value = frequency;
            gain.gain.setValueAtTime(0.0001, audio.currentTime + index * 0.12);
            gain.gain.exponentialRampToValueAtTime(0.08, audio.currentTime + index * 0.12 + 0.02);
            gain.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + index * 0.12 + 0.18);
            oscillator.connect(gain);
            gain.connect(audio.destination);
            oscillator.start(audio.currentTime + index * 0.12);
            oscillator.stop(audio.currentTime + index * 0.12 + 0.2);
          });
          window.setTimeout(() => audio.close().catch(() => {}), 700);
        }
      } catch (_) {}
    }
  }

  async function loadChallenges() {
    if (!state.currentUser || isFaculty()) return;
    const response = await apiFetch('/challenges');
    if (response.status === 401) return showGate('signin');
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Could not load your challenges.');
    state.challenges = Array.isArray(data.challenges) ? data.challenges : [];
    if (!state.challenges.length) {
      state.activeChallengeId = null;
      el.challengeSwitcher.innerHTML = '<option value="">No challenges yet</option>';
      return;
    }
    const active = state.challenges.filter(challenge => challenge.status === 'active');
    const preferred = state.challenges.find(challenge => Number(challenge.id) === Number(state.activeChallengeId));
    const selected = preferred || active[0] || state.challenges[0];
    state.activeChallengeId = Number(selected.id);
    el.challengeSwitcher.replaceChildren();
    state.challenges.forEach(challenge => {
      const option = document.createElement('option');
      option.value = String(challenge.id);
      option.textContent = `${challenge.challenge_name} · ${challenge.target_days} days${challenge.status !== 'active' ? ` (${challenge.status})` : ''}`;
      el.challengeSwitcher.appendChild(option);
    });
    el.challengeSwitcher.value = String(state.activeChallengeId);
    el.restartChallengeBtn.disabled = selected.status !== 'active';
    el.pauseChallengeBtn.textContent = selected.status === 'paused' ? 'Resume' : 'Pause';
    el.pauseChallengeBtn.disabled = !['active', 'paused'].includes(selected.status);
    el.visibilityChallengeBtn.textContent = selected.visibility === 'private' ? 'Make Public' : 'Make Private';
    el.visibilityChallengeBtn.disabled = selected.category === 'Personal Goals & Habits' || !exploreCategories.includes(selected.category);
    el.challengeSwitcher.disabled = false;
  }

  async function loadDaysForActiveProfile() {
    const target = activeProfile();
    const isOwnChallenge = !state.viewingUser && !isFaculty() && Number(state.activeChallengeId) > 0;
    const qs = target && state.viewingUser
      ? `?userId=${encodeURIComponent(target.id)}`
      : isOwnChallenge
        ? `?challenge_id=${encodeURIComponent(state.activeChallengeId)}`
        : '';
    setSyncState('saving', 'Syncing DB...');
    try {
      const res = await apiFetch(isOwnChallenge ? `/challenge-days${qs}` : `/days${qs}`);
      if (res.status === 401) return showGate('signin');
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || `HTTP ${res.status}`);
      }
      const data = await res.json();

      if (isOwnChallenge) {
        const activeChallenge = state.challenges.find(item => Number(item.id) === Number(state.activeChallengeId));
        if (activeChallenge) {
          state.activePrefs = {
            start_date: activeChallenge.start_date,
            custom_title: activeChallenge.challenge_name,
            target_days: Number(activeChallenge.target_days)
          };
          state.myPrefs = { ...state.activePrefs };
          state.settings = {
            ...state.settings,
            challenge_title: activeChallenge.challenge_name,
            subtitle: `${activeChallenge.category}${activeChallenge.subcategory ? ' · ' + activeChallenge.subcategory : ''}`
          };
        }
        state.challengeBadges = data.badges || [];
      }
      state.days = data.days || state.days;
      state.activeStats = data.stats || null;
      if (isOwnChallenge) renderBadgeGallery();
      if (data.settings) {
        state.settings = { ...state.settings, ...data.settings };
      }
      if (data.userPrefs) {
        state.activePrefs = { ...data.userPrefs };
        if (!data.readOnly) {
          state.myPrefs = { ...data.userPrefs };
        }
      }

      const firstPending = state.days.find((d) => d.status === 'Pending');
      state.selectedDay = isReadOnly()
        ? data.stats.lastCompletedDay || 1
        : firstPending
          ? firstPending.day_number
          : 1;

      renderHeader();
      renderStats(data.stats);
      renderGrid();
      renderEditor();
      setSyncState('synced', 'PostgreSQL Synced');
    } catch (err) {
      setSyncState('error', 'Sync Error');
      showToast(err.message || 'Could not load progress.', true);
    }
  }

  async function saveCurrentDay(e) {
    e.preventDefault();
    if (isReadOnly() || !state.currentUser) return;

    const dayNum = state.selectedDay;
    const payload = {
      problem_name: el.problemNameInput.value.trim(),
      topic_tag: el.topicTagInput.value.trim(),
      subtopic: el.subtopicInput.value.trim(),
      learning_type: el.learningTypeInput.value,
      tags: parseTags(el.tagsInput.value),
      status: state.editorStatus,
      notes: el.notesInput.value.trim(),
      solved_date: el.solvedDateInput.value || null,
      day_number: dayNum,
    };

    el.saveDayBtn.disabled = true;
    el.saveDayBtn.textContent = 'Saving...';
    setSyncState('saving', 'Saving...');

    try {
      const dayUrl = state.activeChallengeId
        ? `/challenge-days?challenge_id=${state.activeChallengeId}&day_number=${dayNum}`
        : `/days/${dayNum}`;
      const res = await apiFetch(dayUrl, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.status === 401) return showGate('signin');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);

      state.days[dayNum - 1] = data.day;
      state.activeStats = data.stats || null;
      if (data.badges) state.challengeBadges = data.badges;
      renderGrid();
      renderStats(data.stats);
      renderEditor();
      renderBadgeGallery();
      setSyncState('synced', 'PostgreSQL Synced');
      if (Array.isArray(data.new_badges) && data.new_badges.length) {
        celebrateBadge(data.new_badges[data.new_badges.length - 1]);
      } else {
        showToast(`Day ${dayNum} saved.`);
      }
    } catch (err) {
      setSyncState('error', 'Save Failed');
      showToast(err.message || 'Failed to save day.', true);
    } finally {
      el.saveDayBtn.disabled = false;
      el.saveDayBtn.textContent = 'Save Day';
    }
  }

  async function resetCurrentDay() {
    if (isReadOnly() || !state.currentUser) return;
    const dayNum = state.selectedDay;
    setSyncState('saving', 'Resetting...');
    try {
      const deleteUrl = state.activeChallengeId
        ? `/challenge-days?challenge_id=${state.activeChallengeId}&day_number=${dayNum}`
        : `/days/${dayNum}`;
      const res = await apiFetch(deleteUrl, { method: 'DELETE' });
      if (res.status === 401) return showGate('signin');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
      state.days[dayNum - 1] = data.day;
      renderGrid();
      renderStats(data.stats);
      renderEditor();
      setSyncState('synced', 'PostgreSQL Synced');
      showToast(`Day ${dayNum} reset to Pending`);
    } catch (err) {
      setSyncState('error', 'Reset Failed');
      showToast(err.message || 'Failed to reset day.', true);
    }
  }

  async function saveSettings(e) {
    e.preventDefault();
    if (!isFaculty()) return;
    const payload = {
      challenge_title: el.settingTitle.value.trim(),
      subtitle: el.settingSubtitle.value.trim(),
      start_date: el.settingStartDate.value,
      daily_goal: state.settings.daily_goal || '1 problem / day',
    };

    try {
      const res = await apiFetch('/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
      state.settings = data.settings;
      renderHeader();
      renderEditor();
      el.settingsModal.classList.add('hidden');
      showToast('Settings updated');
    } catch (err) {
      showToast(err.message || 'Failed to save settings.', true);
    }
  }

  function exportJson() {
    const who = activeProfile();
    const slug = who ? who.username : 'progress';
    const blob = new Blob(
      [
        JSON.stringify(
          {
            user: who,
            settings: state.settings,
            stats: computeLocalStats(state.days),
            days: state.days,
            exported_at: new Date().toISOString(),
          },
          null,
          2
        ),
      ],
      { type: 'application/json' }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `challenge-progress-${slug}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast('Exported JSON backup');
  }

  // Auth Gate Handlers
  el.gateTabSignIn.addEventListener('click', () => setGateTab('signin'));
  el.gateTabSignUp.addEventListener('click', () => setGateTab('signup'));
  el.openForgotBtn.addEventListener('click', () => {
    el.forgotEmail.value = el.loginEmail.value.trim();
    setGateTab('forgot');
  });
  el.openClaimLink.addEventListener('click', () => setGateTab('claim'));
  el.backToSignInFromForgot.addEventListener('click', () => setGateTab('signin'));
  el.backToSignInFromClaim.addEventListener('click', () => setGateTab('signin'));
  el.backToSignInFromReset.addEventListener('click', () => {
    state.pendingResetToken = '';
    setGateTab('signin');
  });

  el.gateForgotForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    el.gateForgotError.classList.add('hidden');
    el.gateForgotSuccess.classList.add('hidden');
    el.gateForgotSubmitBtn.disabled = true;
    try {
      const res = await apiFetch('/session/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: el.forgotEmail.value.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not send reset request.');
      el.gateForgotSuccess.textContent =
        data.message ||
        'If an account matches that email address, a reset link has been sent (valid for 20 minutes).';
      el.gateForgotSuccess.classList.remove('hidden');
      el.gateForgotForm.reset();
    } catch (err) {
      el.gateForgotError.textContent = err.message;
      el.gateForgotError.classList.remove('hidden');
    } finally {
      el.gateForgotSubmitBtn.disabled = false;
    }
  });

  el.gateResetForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    el.gateResetError.classList.add('hidden');
    el.gateResetSuccess.classList.add('hidden');

    const pw = el.resetNewPassword.value;
    const confirmPw = el.resetConfirmPassword.value;
    if (pw !== confirmPw) {
      el.gateResetError.textContent = 'Passwords do not match.';
      el.gateResetError.classList.remove('hidden');
      return;
    }
    if (!state.pendingResetToken) {
      el.gateResetError.textContent = 'Reset token is missing. Please request a new reset link.';
      el.gateResetError.classList.remove('hidden');
      return;
    }

    el.gateResetSubmitBtn.disabled = true;
    try {
      const res = await apiFetch('/session/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token: state.pendingResetToken,
          password: pw,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not reset password.');
      state.pendingResetToken = '';
      el.gateResetForm.reset();
      el.gateResetSuccess.textContent =
        data.message ||
        'Password updated and all previous sessions signed out. You can sign in now.';
      el.gateResetSuccess.classList.remove('hidden');
      showToast('Password updated! Please sign in.');
    } catch (err) {
      el.gateResetError.textContent = err.message;
      el.gateResetError.classList.remove('hidden');
    } finally {
      el.gateResetSubmitBtn.disabled = false;
    }
  });

  el.loginEmail.addEventListener('input', () => {
    state.loginOtpSent = false;
    state.loginEmailVerified = false;
    el.loginCodeField.classList.add('hidden');
    el.loginVerificationCode.required = false;
    el.loginVerificationCode.value = '';
    el.gateLoginSubmitBtn.textContent = 'Sign In';
  });

  el.gateLoginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    el.gateLoginError.classList.add('hidden');
    el.gateLoginSubmitBtn.disabled = true;
    try {
      const email = el.loginEmail.value.trim().toLowerCase();
      const platformAuth = window.hatchable && window.hatchable.auth;
      if (!platformAuth) throw new Error('Secure email verification is temporarily unavailable. Please refresh and try again.');

      if (!state.loginEmailVerified) {
        if (!state.loginOtpSent) {
          const started = await window.hatchable.auth.startLogin({ email });
          state.loginHasPasskey = !!started.has_passkey;
          if (state.loginHasPasskey && platformAuth.supportsPasskeys()) {
            try {
              const passkeyResult = await window.hatchable.auth.signInWithPasskey({ email });
              if (passkeyResult && passkeyResult.user && String(passkeyResult.user.email || '').toLowerCase() === email) {
                state.loginEmailVerified = true;
              }
            } catch (_) {
              // A dismissed or unavailable passkey falls back to the emailed code.
            }
          }
          if (!state.loginEmailVerified) {
            state.loginOtpSent = true;
            el.loginCodeField.classList.remove('hidden');
            el.loginVerificationCode.required = true;
            el.gateLoginSubmitBtn.textContent = 'Verify Email & Sign In';
            el.loginVerificationCode.focus();
            el.gateLoginError.textContent = 'A 6-digit verification code has been sent to your email.';
            el.gateLoginError.classList.remove('hidden');
            return;
          }
        } else {
          const verified = await window.hatchable.auth.verifyCode({
            email,
            code: el.loginVerificationCode.value.trim(),
          });
          if (!verified || !verified.user || String(verified.user.email || '').toLowerCase() !== email) {
            throw new Error('The verified email does not match. Please request a new code.');
          }
          state.loginEmailVerified = true;
        }
        el.loginCodeField.classList.add('hidden');
        el.loginVerificationCode.required = false;
        el.gateLoginSubmitBtn.textContent = 'Sign In';
      }

      const res = await apiFetch('/session/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password: el.loginPassword.value }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Sign in failed.');
      el.gateLoginForm.reset();
      state.loginOtpSent = false;
      state.loginEmailVerified = false;
      await enterApp(data.user);
      await maybeOfferPasskey(platformAuth, state.loginHasPasskey);
      showToast(`Signed in as ${data.user.name}`);
    } catch (err) {
      el.gateLoginError.textContent = err.message || 'Sign in failed.';
      el.gateLoginError.classList.remove('hidden');
    } finally {
      el.gateLoginSubmitBtn.disabled = false;
    }
  });

  document.querySelectorAll('[data-toggle-password]').forEach((button) => {
    button.addEventListener('click', () => {
      const input = document.getElementById(button.dataset.togglePassword);
      if (!input) return;
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      button.textContent = show ? 'Hide' : 'Show';
      button.setAttribute('aria-pressed', String(show));
    });
  });

  el.signupEmail.addEventListener('input', () => {
    state.signupOtpSent = false;
    state.signupEmailVerified = false;
    el.signupCodeField.classList.add('hidden');
    el.signupVerificationCode.required = false;
    el.signupVerificationCode.value = '';
    el.gateSignUpSubmitBtn.textContent = 'Create Account';
  });

  el.gateSignUpForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    el.gateSignUpError.classList.add('hidden');
    if (el.signupPassword.value !== el.signupConfirmPassword.value) {
      el.gateSignUpError.textContent = 'Passwords do not match. Please check both fields.';
      el.gateSignUpError.classList.remove('hidden');
      el.signupConfirmPassword.focus();
      return;
    }
    el.gateSignUpSubmitBtn.disabled = true;
    try {
      const email = el.signupEmail.value.trim().toLowerCase();
      const platformAuth = window.hatchable && window.hatchable.auth;
      if (!platformAuth) throw new Error('Secure email verification is temporarily unavailable. Please refresh and try again.');

      if (!state.signupEmailVerified) {
        if (!state.signupOtpSent) {
          const started = await platformAuth.startLogin({ email });
          state.signupHasPasskey = !!started.has_passkey;
          state.signupOtpSent = true;
          el.signupCodeField.classList.remove('hidden');
          el.signupVerificationCode.required = true;
          el.gateSignUpSubmitBtn.textContent = 'Verify Email & Create Account';
          el.signupVerificationCode.focus();
          el.gateSignUpError.textContent = 'A 6-digit verification code has been sent to your email.';
          el.gateSignUpError.classList.remove('hidden');
          return;
        }

        const verified = await platformAuth.verifyCode({
          email,
          code: el.signupVerificationCode.value.trim(),
        });
        if (!verified || !verified.user || String(verified.user.email || '').toLowerCase() !== email) {
          throw new Error('The verified email does not match. Please request a new code.');
        }
        state.signupEmailVerified = true;
        el.signupCodeField.classList.add('hidden');
        el.signupVerificationCode.required = false;
        el.gateSignUpSubmitBtn.textContent = 'Create Account';
      }

      const res = await apiFetch('/session/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: el.signupName.value.trim(),
          roll_no: el.signupRollNo.value.trim(),
          organization: document.getElementById('signupOrganization').value.trim(),
          username: el.signupUsername.value.trim(),
          email,
          password: el.signupPassword.value,
          confirm_password: el.signupConfirmPassword.value,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Registration failed.');
      el.gateSignUpForm.reset();
      state.signupOtpSent = false;
      state.signupEmailVerified = false;
      await enterApp(data.user);
      await maybeOfferPasskey(platformAuth, state.signupHasPasskey);
      showToast(`Welcome, ${data.user.name}!`);
    } catch (err) {
      el.gateSignUpError.textContent = err.message || 'Registration failed.';
      el.gateSignUpError.classList.remove('hidden');
    } finally {
      el.gateSignUpSubmitBtn.disabled = false;
    }
  });

  const challengeIdeas = {
    'Programming & DSA': ['111 Days of DSA Practice', '30 Days of C Programming', 'Daily Problem Solving', 'Build Strong Programming Fundamentals'],
    'Web Development': ['30 Days of Web Development', 'Build One Project Every Week', 'Frontend Foundations'],
    'AI & Machine Learning': ['30 Days of AI Learning', 'Machine Learning Foundations', 'Build AI Projects'],
    'Cybersecurity': ['30 Days of Cybersecurity Basics', 'Ethical Hacking Foundations', 'Daily Security Labs'],
    'Mathematics': ['30 Days of Mathematics Practice', 'Daily Problem Solving', 'Build Mathematical Foundations'],
    'Reading & Learning': ['Read Every Day', '30 Days of Deep Learning', 'One Book at a Time'],
    'Writing & Journaling': ['30 Days of Daily Writing', 'Build a Journaling Habit', 'Write Every Day'],
    'Communication & English': ['30 Days of Better Communication', 'Daily English Practice', 'Speak with Confidence'],
    'Language Learning': ['30 Days of Language Practice', 'Learn 10 Words a Day', 'Daily Speaking Practice'],
    'Art & Drawing': ['30 Days of Sketching', 'Daily Drawing Practice', 'Explore Creative Art'],
    'Music & Instruments': ['30 Days of Music Practice', 'Daily Instrument Practice', 'Learn a New Song Every Week'],
    'Video Editing & Content Creation': ['30 Days of Content Creation', 'Daily Editing Practice', 'Create One Video Every Week'],
    'Fitness & Exercise': ['30 Days of Consistent Movement', 'Build a Daily Exercise Habit', 'Strength & Mobility Practice'],
    'Yoga & Mindfulness': ['21 Days of Mindful Practice', 'Daily Yoga Habit', 'Make Space for Calm'],
    'Productivity & Time Management': ['30 Days of Focus', 'Build a Better Daily Routine', 'Consistent Deep Work'],
    'Business & Entrepreneurship': ['30 Days of Business Learning', 'Validate One Idea', 'Daily Entrepreneurship Practice'],
    'Personal Finance': ['30 Days of Financial Learning', 'Build a Money Management Habit', 'Daily Finance Basics'],
    'Critical Thinking & Problem Solving': ['30 Days of Critical Thinking', 'Daily Logic Practice', 'Solve One Problem a Day'],
    'Science & Research': ['30 Days of Scientific Learning', 'Daily Research Practice', 'Explore One Concept a Day'],
    'Personal Development': ['30 Days of Personal Growth', 'Build One Better Habit', 'Daily Self-Improvement'],
    'Personal Goals & Habits': ['30 Days of Consistency', 'Build a Better Routine', 'One Small Win Every Day']
  };
  const subcategoryIdeas = {
    'Programming & DSA': ['C Programming', 'Data Structures', 'Algorithms', 'Problem Solving', 'Competitive Programming'],
    'Web Development': ['HTML & CSS', 'JavaScript', 'Frontend', 'Backend', 'Full-Stack Projects'],
    'AI & Machine Learning': ['Machine Learning', 'Deep Learning', 'Generative AI', 'Natural Language Processing', 'Computer Vision', 'AI Projects'],
    'Cybersecurity': ['Networking Basics', 'Linux', 'Web Security', 'Ethical Hacking Concepts', 'Security Fundamentals'],
    'Mathematics': ['Algebra', 'Calculus', 'Discrete Mathematics', 'Statistics', 'Problem Solving'],
    'Reading & Learning': ['Non-fiction', 'Technical Books', 'Fiction', 'Research Papers', 'Daily Study'],
    'Writing & Journaling': ['Creative Writing', 'Technical Writing', 'Journaling', 'Essays', 'Storytelling'],
    'Communication & English': ['Spoken English', 'Vocabulary', 'Public Speaking', 'Writing Skills', 'Listening Practice'],
    'Language Learning': ['Vocabulary', 'Grammar', 'Speaking', 'Listening', 'Reading'],
    'Art & Drawing': ['Sketching', 'Digital Art', 'Painting', 'Perspective', 'Character Design'],
    'Music & Instruments': ['Piano', 'Guitar', 'Singing', 'Music Theory', 'Daily Practice'],
    'Video Editing & Content Creation': ['Video Editing', 'Storytelling', 'Motion Graphics', 'Short-form Content', 'Filmmaking'],
    'Fitness & Exercise': ['Strength Training', 'Mobility', 'Running', 'Calisthenics', 'General Fitness'],
    'Yoga & Mindfulness': ['Yoga', 'Meditation', 'Breathing', 'Mindfulness', 'Relaxation'],
    'Productivity & Time Management': ['Time Blocking', 'Deep Work', 'Planning', 'Focus', 'Habit Building'],
    'Business & Entrepreneurship': ['Business Fundamentals', 'Marketing', 'Sales', 'Product Building', 'Startup Research'],
    'Personal Finance': ['Budgeting', 'Saving', 'Financial Literacy', 'Investing Education', 'Money Management'],
    'Critical Thinking & Problem Solving': ['Logic', 'Reasoning', 'Decision Making', 'Puzzles', 'Analytical Thinking'],
    'Science & Research': ['Physics', 'Chemistry', 'Biology', 'Scientific Reading', 'Research Methods'],
    'Personal Development': ['Self-Discipline', 'Confidence', 'Emotional Skills', 'Daily Routine', 'Reflection'],
    'Personal Goals & Habits': ['Morning Routine', 'Reading Habit', 'Learning Habit', 'Journaling', 'Personal Goal']
  };

  function renderSubcategoryOptions() {
    const options = subcategoryIdeas[el.onboardCategory.value] || [];
    el.onboardSubcategory.replaceChildren();
    const placeholder = document.createElement('option');
    placeholder.value = '';
    placeholder.textContent = 'Choose a subcategory';
    el.onboardSubcategory.appendChild(placeholder);
    options.forEach(value => {
      const option = document.createElement('option');
      option.value = value;
      option.textContent = value;
      el.onboardSubcategory.appendChild(option);
    });
    const custom = document.createElement('option');
    custom.value = '__custom__';
    custom.textContent = '+ Add my own subcategory';
    el.onboardSubcategory.appendChild(custom);
    el.customSubcategoryWrap.classList.add('hidden');
    el.onboardCustomSubcategory.value = '';
  }

  function renderChallengeSuggestions() {
    const category = el.onboardCategory.value;
    const ideas = challengeIdeas[category] || ['30 Days of Consistency', 'Daily Progress Challenge', 'Build a New Habit'];
    el.challengeSuggestions.innerHTML = ideas.map(name => `<button type="button" class="topic-chip" data-challenge-idea="${name.replace(/"/g, '&quot;')}">${name}</button>`).join('');
  }
  function localDateInputValue() {
    const now = new Date();
    const offset = now.getTimezoneOffset();
    return new Date(now.getTime() - offset * 60000).toISOString().slice(0, 10);
  }

  function updateStartDateVisibility() {
    const selectedVisibility = document.querySelector('input[name="onboardVisibility"]:checked')?.value || 'public';
    const isPrivate = selectedVisibility === 'private';
    el.onboardStartDateWrap.classList.toggle('hidden', !isPrivate);
    el.onboardStartDate.required = isPrivate;
    const today = localDateInputValue();
    el.onboardStartDate.max = today;
    if (!el.onboardStartDate.value) el.onboardStartDate.value = today;
    if (!isPrivate) el.onboardStartDate.value = today;
  }

  el.onboardCategory.addEventListener('change', () => {
    el.customCategoryWrap.classList.toggle('hidden', el.onboardCategory.value !== 'Customize Your Category');
    const privateOnly = ['Customize Your Category', 'Personal Goals & Habits'].includes(el.onboardCategory.value);
    const publicRadio = document.querySelector('input[name="onboardVisibility"][value="public"]');
    const privateRadio = document.querySelector('input[name="onboardVisibility"][value="private"]');
    if (publicRadio) publicRadio.disabled = privateOnly;
    if (privateRadio && privateOnly) privateRadio.checked = true;
    updateStartDateVisibility();
    renderSubcategoryOptions();
    renderChallengeSuggestions();
  });
  document.querySelectorAll('input[name="onboardVisibility"]').forEach(radio => {
    radio.addEventListener('change', updateStartDateVisibility);
  });
  el.onboardStartDate.value = localDateInputValue();
  updateStartDateVisibility();
  el.onboardSubcategory.addEventListener('change', () => {
    el.customSubcategoryWrap.classList.toggle('hidden', el.onboardSubcategory.value !== '__custom__');
  });
  el.challengeSuggestions.addEventListener('click', (event) => {
    const button = event.target.closest('[data-challenge-idea]');
    if (button) el.onboardChallengeName.value = button.dataset.challengeIdea;
  });
  el.onboardingForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    el.onboardingError.classList.add('hidden');
    el.onboardingSubmit.disabled = true;
    const visibility = document.querySelector('input[name="onboardVisibility"]:checked')?.value || 'public';
    try {
      const response = await apiFetch(state.onboardingComplete ? '/challenges' : '/onboarding', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category: el.onboardCategory.value,
          custom_category: el.onboardCustomCategory.value.trim(),
          subcategory: el.onboardSubcategory.value === '__custom__' ? el.onboardCustomSubcategory.value.trim() : el.onboardSubcategory.value,
          challenge_name: el.onboardChallengeName.value.trim(),
          target_days: Number(el.onboardDuration.value),
          start_date: visibility === 'private' ? el.onboardStartDate.value : localDateInputValue(),
          visibility,
          motivation: el.onboardMotivation.value,
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
        })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not create your challenge.');
      state.activeChallengeId = Number(data.challenge?.id || state.activeChallengeId);
      state.onboardingComplete = true;
      el.onboardingScreen.classList.add('hidden');
      await enterApp(state.currentUser);
      showToast(state.challenges.length > 1 ? 'New challenge created. Your previous progress is safe.' : 'Your challenge begins today. Every completed day moves you closer to the person you are building.');
    } catch (error) {
      el.onboardingError.textContent = error.message || 'Something went wrong.';
      el.onboardingError.classList.remove('hidden');
    } finally {
      el.onboardingSubmit.disabled = false;
    }
  });

  el.challengeSwitcher.addEventListener('change', async () => {
    const nextId = Number(el.challengeSwitcher.value);
    if (!nextId || nextId === Number(state.activeChallengeId)) return;
    state.activeChallengeId = nextId;
    await loadChallenges();
    await Promise.all([loadDaysForActiveProfile(), loadLeaderboard(1)]);
  });

  el.addChallengeBtn.addEventListener('click', () => {
    if (state.challenges.filter(item => item.status === 'active').length >= 5) {
      return showToast('You can keep up to 5 active challenges. Pause one before creating another.', true);
    }
    el.onboardingForm.reset();
    el.onboardStartDate.value = localDateInputValue();
    el.onboardStartDate.max = localDateInputValue();
    el.onboardStartDateWrap.classList.add('hidden');
    el.customCategoryWrap.classList.add('hidden');
    el.customSubcategoryWrap.classList.add('hidden');
    renderSubcategoryOptions();
    el.challengeSuggestions.replaceChildren();
    el.onboardingError.classList.add('hidden');
    el.onboardingSubmit.textContent = 'Create My Challenge →';
    const publicChoice = document.querySelector('input[name="onboardVisibility"][value="public"]');
    if (publicChoice) { publicChoice.checked = true; publicChoice.disabled = false; }
    updateStartDateVisibility();
    el.onboardingScreen.classList.remove('hidden');
  });

  const closeBadgeModal = () => el.badgeCelebration.classList.add('hidden');
  el.closeBadgeCelebration.addEventListener('click', closeBadgeModal);
  el.continueBadgeCelebration.addEventListener('click', closeBadgeModal);
  el.badgeCelebration.addEventListener('click', event => {
    if (event.target === el.badgeCelebration) closeBadgeModal();
  });

  async function loadChallengeHistory() {
    if (!state.activeChallengeId) return;
    el.attemptHistoryPanel.classList.remove('hidden');
    el.attemptHistoryList.textContent = 'Loading attempt history…';
    try {
      const response = await apiFetch(`/challenge-history?challenge_id=${state.activeChallengeId}`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not load attempt history.');
      el.attemptHistoryList.replaceChildren();
      (data.attempts || []).forEach(attempt => {
        const row = document.createElement('article');
        row.className = 'attempt-history-row';
        const heading = document.createElement('strong');
        heading.textContent = `Attempt ${attempt.attempt_number} · ${attempt.status}`;
        const dates = document.createElement('span');
        dates.textContent = `${attempt.started_at} → ${attempt.ended_at || 'In progress'}`;
        const stats = document.createElement('small');
        stats.textContent = `${attempt.completed_days} completed days · longest streak ${attempt.longest_streak} days`;
        row.append(heading, dates, stats);
        el.attemptHistoryList.appendChild(row);
      });
      if (!data.attempts?.length) el.attemptHistoryList.textContent = 'No previous attempts yet. Your journey will be recorded here when you restart.';
    } catch (error) {
      el.attemptHistoryList.textContent = error.message || 'Could not load history.';
    }
  }

  el.visibilityChallengeBtn.addEventListener('click', async () => {
    const challenge = state.challenges.find(item => Number(item.id) === Number(state.activeChallengeId));
    if (!challenge || !exploreCategories.includes(challenge.category)) return;
    const visibility = challenge.visibility === 'private' ? 'public' : 'private';
    const explanation = visibility === 'private'
      ? 'Make this challenge private? Your identity and progress will disappear from public leaderboards and Explore.'
      : 'Make this challenge public? Your challenge name, username, and progress will appear in public Explore and its category leaderboard.';
    if (!window.confirm(explanation)) return;
    el.visibilityChallengeBtn.disabled = true;
    try {
      const response = await apiFetch('/challenge-actions', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ challenge_id: state.activeChallengeId, visibility })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not update visibility.');
      await loadChallenges();
      await loadLeaderboard(1);
      showToast(visibility === 'private' ? 'Challenge is now private.' : 'Challenge is now public.');
    } catch (error) {
      showToast(error.message || 'Visibility update failed.', true);
    } finally {
      el.visibilityChallengeBtn.disabled = false;
    }
  });

  el.pauseChallengeBtn.addEventListener('click', async () => {
    const challenge = state.challenges.find(item => Number(item.id) === Number(state.activeChallengeId));
    if (!challenge) return;
    const action = challenge.status === 'paused' ? 'resume' : 'pause';
    const message = action === 'pause'
      ? 'Pause this challenge? Your progress and badges will be kept.'
      : 'Resume this challenge and continue tracking?';
    if (!window.confirm(message)) return;
    el.pauseChallengeBtn.disabled = true;
    try {
      const response = await apiFetch('/challenge-actions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ challenge_id: state.activeChallengeId, action })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not update challenge status.');
      await loadChallenges();
      await loadDaysForActiveProfile();
      showToast(action === 'pause' ? 'Challenge paused. Your progress is safe.' : 'Challenge resumed. Keep moving forward.');
    } catch (error) {
      showToast(error.message || 'Could not update challenge.', true);
    } finally {
      el.pauseChallengeBtn.disabled = false;
    }
  });

  el.historyChallengeBtn.addEventListener('click', loadChallengeHistory);
  el.closeAttemptHistoryBtn.addEventListener('click', () => el.attemptHistoryPanel.classList.add('hidden'));

  el.restartChallengeBtn.addEventListener('click', async () => {
    const challenge = state.challenges.find(item => Number(item.id) === Number(state.activeChallengeId));
    if (!challenge) return;
    const confirmed = window.confirm(`Restart "${challenge.challenge_name}" from Day 1? Your previous attempt and earned badges will be preserved in history.`);
    if (!confirmed) return;
    el.restartChallengeBtn.disabled = true;
    try {
      const response = await apiFetch('/challenge-actions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ challenge_id: state.activeChallengeId, action: 'restart' })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not restart this challenge.');
      await loadChallenges();
      await loadDaysForActiveProfile();
      showToast('A fresh attempt begins. Your earned badges remain yours.');
    } catch (error) {
      showToast(error.message || 'Restart failed.', true);
    } finally {
      el.restartChallengeBtn.disabled = false;
    }
  });

  el.gateClaimForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    el.gateClaimError.classList.add('hidden');
    el.gateClaimSubmitBtn.disabled = true;
    try {
      const res = await apiFetch('/session/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'claim',
          username: el.claimUsername.value.trim(),
          email: el.claimEmail.value.trim(),
          password: el.claimPassword.value,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Account activation failed.');
      el.gateClaimForm.reset();
      await enterApp(data.user);
      showToast(`Account activated & secured for ${data.user.name}!`);
    } catch (err) {
      el.gateClaimError.textContent = err.message;
      el.gateClaimError.classList.remove('hidden');
    } finally {
      el.gateClaimSubmitBtn.disabled = false;
    }
  });

  async function logoutCurrentUser() {
    try { await apiFetch('/session/logout', { method: 'POST' }); } catch (_) {}
    state.currentUser = null;
    state.challenges = [];
    state.activeChallengeId = null;
    el.onboardingScreen.classList.add('hidden');
    showGate('signin');
    showToast('Logged out safely.');
  }
  el.logoutBtn.addEventListener('click', logoutCurrentUser);
  el.onboardingLogoutBtn.addEventListener('click', logoutCurrentUser);

  // App Event Bindings
  el.tabTrackerBtn.addEventListener('click', () => switchTab('tracker'));
  el.tabLeaderboardBtn.addEventListener('click', () => switchTab('leaderboard'));
  el.tabExploreBtn.addEventListener('click', () => switchTab('explore'));
  el.exploreCategory.addEventListener('change', () => { el.exploreSubcategory.value = ''; el.exploreDuration.value = 'all'; loadExplore(); });
  el.exploreDuration.addEventListener('change', loadExplore);
  el.exploreSubcategory.addEventListener('change', loadExplore);
  el.tabFacultyBtn.addEventListener('click', () => switchTab('faculty'));
  el.refreshLeaderboardBtn.addEventListener('click', () => loadLeaderboard(state.lbPage));
  el.adminLbCategory.addEventListener('change', () => loadLeaderboard(1));
  el.adminLbDuration.addEventListener('change', () => loadLeaderboard(1));
  el.lbPrevBtn.addEventListener('click', () => {
    if (state.lbPage > 1) loadLeaderboard(state.lbPage - 1);
  });
  el.lbNextBtn.addEventListener('click', () => {
    if (state.lbPage < state.lbTotalPages) loadLeaderboard(state.lbPage + 1);
  });

  el.refreshFacultyBtn.addEventListener('click', () => {
    loadFacultyStudents(state.facPage);
    loadAdminEmails();
  });
  el.facPrevBtn.addEventListener('click', () => {
    if (state.facPage > 1) loadFacultyStudents(state.facPage - 1);
  });
  el.facNextBtn.addEventListener('click', () => {
    if (state.facPage < state.facTotalPages) loadFacultyStudents(state.facPage + 1);
  });
  el.exportCsvBtn.addEventListener('click', exportClassCsv);
  el.addAdminEmailForm.addEventListener('submit', addAdminEmail);

  el.openAddStudentBtn.addEventListener('click', () => {
    el.addStudentError.classList.add('hidden');
    el.addStudentModal.classList.remove('hidden');
  });
  const closeAddStudent = () => el.addStudentModal.classList.add('hidden');
  el.closeAddStudentBtn.addEventListener('click', closeAddStudent);
  el.cancelAddStudentBtn.addEventListener('click', closeAddStudent);
  el.addStudentModal.addEventListener('click', (e) => {
    if (e.target === el.addStudentModal) closeAddStudent();
  });
  el.addStudentForm.addEventListener('submit', handleAddStudent);

  document.querySelectorAll('.fac-filter-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      document
        .querySelectorAll('.fac-filter-pill')
        .forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      state.facultyFilter = btn.dataset.facFilter;
      state.facPage = 1;
      loadFacultyStudents(1);
    });
  });

  el.facultySearchInput.addEventListener('input', (e) => {
    state.facultySearch = e.target.value;
    state.facPage = 1;
    clearTimeout(state.facSearchTimer);
    state.facSearchTimer = setTimeout(() => {
      loadFacultyStudents(1);
    }, 280);
  });

  el.exitReadonlyBtn.addEventListener('click', () => {
    state.viewingUser = null;
    if (isFaculty()) switchTab('faculty');
    loadDaysForActiveProfile();
  });

  el.statusGroup.querySelectorAll('.status-opt').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (isReadOnly()) return;
      updateEditorStatusUI(btn.dataset.status);
    });
  });

  document.querySelectorAll('.filter-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      document
        .querySelectorAll('.filter-pill')
        .forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      state.activeFilter = btn.dataset.filter;
      renderGrid();
    });
  });

  el.searchInput.addEventListener('input', (e) => {
    state.searchQuery = e.target.value;
    renderGrid();
  });

  el.topicTagInput.addEventListener('input', renderTopicChips);
  el.tagsInput.addEventListener('input', renderTagChips);

  el.jumpNextBtn.addEventListener('click', () => {
    const nextPending = state.days.find((d) => d.status === 'Pending');
    if (nextPending) {
      selectDay(nextPending.day_number);
      if (!isReadOnly()) el.problemNameInput.focus();
    } else {
      showToast(`All ${getActiveTotalDays()} days are completed!`);
    }
  });

  el.prevDayBtn.addEventListener('click', () => selectDay(state.selectedDay - 1));
  el.nextDayBtn.addEventListener('click', () => selectDay(state.selectedDay + 1));
  el.dayForm.addEventListener('submit', saveCurrentDay);
  el.resetDayBtn.addEventListener('click', resetCurrentDay);
  el.exportBtn.addEventListener('click', exportJson);

  el.settingsBtn.addEventListener('click', () => {
    if (!isFaculty()) return;
    el.settingTitle.value = state.settings.challenge_title || '';
    el.settingSubtitle.value = state.settings.subtitle || '';
    el.settingStartDate.value = state.settings.start_date || '2026-12-19';
    el.settingsModal.classList.remove('hidden');
  });

  el.customizeBtn.addEventListener('click', async () => {
    if (!state.currentUser) return;
    el.customizeError.classList.add('hidden');
    // Fetch fresh saved preferences for the authenticated user
    try {
      const res = await apiFetch('/user-preferences');
      if (res.ok) {
        const data = await res.json();
        if (data.preferences) state.myPrefs = { ...data.preferences };
      }
    } catch (_) {}
    el.prefCustomTitle.value = state.myPrefs.custom_title || '';
    el.prefStartDate.value =
      state.myPrefs.start_date || state.settings.start_date || '2026-12-19';
    el.prefTargetDays.value = String(state.myPrefs.target_days || TOTAL_DAYS);
    el.customizeModal.classList.remove('hidden');
  });

  const closeCustomize = () => el.customizeModal.classList.add('hidden');
  el.closeCustomizeBtn.addEventListener('click', closeCustomize);
  el.cancelCustomizeBtn.addEventListener('click', closeCustomize);
  el.customizeModal.addEventListener('click', (e) => {
    if (e.target === el.customizeModal) closeCustomize();
  });

  el.customizeForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    el.customizeError.classList.add('hidden');
    el.saveCustomizeBtn.disabled = true;
    const payload = {
      custom_title: el.prefCustomTitle.value.trim(),
      start_date: el.prefStartDate.value,
      target_days: Number(el.prefTargetDays.value),
    };
    try {
      const res = await apiFetch('/user-preferences', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.status === 401) return showGate('signin');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
      state.myPrefs = { ...data.preferences };
      closeCustomize();
      // Exit read-only view if open so the user immediately sees their own customized tracker
      state.viewingUser = null;
      await Promise.all([loadDaysForActiveProfile(), loadLeaderboard(state.lbPage)]);
      showToast('Your personal challenge setup has been saved!');
    } catch (err) {
      el.customizeError.textContent = err.message || 'Could not save customization.';
      el.customizeError.classList.remove('hidden');
    } finally {
      el.saveCustomizeBtn.disabled = false;
    }
  });

  const closeSettings = () => el.settingsModal.classList.add('hidden');
  el.closeSettingsBtn.addEventListener('click', closeSettings);
  el.cancelSettingsBtn.addEventListener('click', closeSettings);
  el.settingsModal.addEventListener('click', (e) => {
    if (e.target === el.settingsModal) closeSettings();
  });
  el.settingsForm.addEventListener('submit', saveSettings);

  const closeResetLinkModal = () => el.resetLinkModal.classList.add('hidden');
  el.closeResetLinkBtn.addEventListener('click', closeResetLinkModal);
  el.doneResetLinkBtn.addEventListener('click', closeResetLinkModal);
  el.resetLinkModal.addEventListener('click', (e) => {
    if (e.target === el.resetLinkModal) closeResetLinkModal();
  });
  el.copyResetLinkBtn.addEventListener('click', async () => {
    const val = el.resetLinkUrlInput.value;
    if (!val) return;
    try {
      await navigator.clipboard.writeText(val);
      showToast('Reset link copied to clipboard.');
    } catch (_) {
      el.resetLinkUrlInput.select();
      document.execCommand('copy');
      showToast('Reset link copied.');
    }
  });

  // Boot: handle ?reset_token=... first, otherwise strictly check HTTP-only session cookie
  async function boot() {
    try {
      const params = new URLSearchParams(window.location.search);
      const resetToken = params.get('reset_token');
      if (resetToken) {
        state.pendingResetToken = resetToken.trim();
        params.delete('reset_token');
        const nextQs = params.toString();
        const cleanUrl = `${window.location.pathname}${nextQs ? `?${nextQs}` : ''}${window.location.hash}`;
        window.history.replaceState({}, document.title, cleanUrl);
        showGate('reset');
        return;
      }

      const res = await apiFetch('/session/me');
      if (!res.ok) return showGate('signin');
      const data = await res.json();
      if (!data.user) return showGate('signin');
      await enterApp(data.user);
    } catch (_) {
      showGate('signin');
    }
  }

  boot();
})();
