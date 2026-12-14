package com.example.SIMATS.navigation

import android.app.Activity
import androidx.activity.compose.BackHandler
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.lifecycle.viewmodel.compose.viewModel
import com.example.SIMATS.data.local.SessionManager
import com.example.SIMATS.data.model.NotificationType
import com.example.SIMATS.data.model.UserAuthState
import com.example.SIMATS.data.model.UserRole
import com.example.SIMATS.data.repository.NotificationRepositoryImpl
import com.example.SIMATS.ui.adddoctor.AddDoctorScreen
import com.example.SIMATS.ui.adddoctor.AddDoctorViewModel
import com.example.SIMATS.ui.admindashboard.AdminDashboardScreen
import com.example.SIMATS.ui.admindashboard.AdminDashboardViewModel
import com.example.SIMATS.ui.adminnotifications.AdminNotificationsScreen
import com.example.SIMATS.ui.adminprofile.AdminProfileScreen
import com.example.SIMATS.ui.adminprofile.AdminProfileViewModel
import com.example.SIMATS.ui.adminsettings.AdminSettingsScreen
import com.example.SIMATS.ui.adminsettings.AdminSettingsViewModel
import com.example.SIMATS.ui.ai.AiChatScreen
import com.example.SIMATS.ui.ai.AiChatViewModel
import com.example.SIMATS.ui.babydevelopment.BabyDevelopmentScreen
import com.example.SIMATS.ui.babydevelopment.BabyDevelopmentViewModel
import com.example.SIMATS.ui.bloodpressure.BloodPressureScreen
import com.example.SIMATS.ui.bloodpressure.BloodPressureViewModel
import com.example.SIMATS.ui.calendar.AppointmentsCalendarScreen
import com.example.SIMATS.ui.calendar.AppointmentsCalendarUiEvent
import com.example.SIMATS.ui.calendar.AppointmentsCalendarViewModel
import com.example.SIMATS.ui.doctoradvice.DoctorAdviceScreen
import com.example.SIMATS.ui.doctoradvice.DoctorAdviceViewModel
import com.example.SIMATS.ui.doctoravailability.DoctorAvailabilityScreen
import com.example.SIMATS.ui.doctoravailability.DoctorAvailabilityViewModel
import com.example.SIMATS.ui.doctornotifications.DoctorNotificationsScreen
import com.example.SIMATS.ui.doctorprofile.DoctorProfileScreen
import com.example.SIMATS.ui.doctorprofile.DoctorProfileViewModel
import com.example.SIMATS.ui.doctorschedule.DoctorScheduleScreen
import com.example.SIMATS.ui.doctorschedule.DoctorScheduleUiEvent
import com.example.SIMATS.ui.doctorschedule.DoctorScheduleViewModel
import com.example.SIMATS.ui.duedate.DueDateScreen
import com.example.SIMATS.ui.duedate.DueDateViewModel
import com.example.SIMATS.ui.eprescription.DoctorEPrescriptionScreen
import com.example.SIMATS.ui.eprescription.DoctorEPrescriptionViewModel
import com.example.SIMATS.ui.eprescription.PatientEPrescriptionsScreen
import com.example.SIMATS.ui.eprescription.PatientEPrescriptionsViewModel
import com.example.SIMATS.ui.eprescription.PharmacyVerificationScreen
import com.example.SIMATS.ui.eprescription.PharmacyVerificationViewModel
import com.example.SIMATS.ui.healthreport.HealthReportScreen
import com.example.SIMATS.ui.healthreport.HealthReportViewModel
import com.example.SIMATS.ui.home.HomeScreen
import com.example.SIMATS.ui.home.HomeUiEvent
import com.example.SIMATS.ui.home.HomeViewModel
import com.example.SIMATS.ui.login.LoginScreen
import com.example.SIMATS.ui.login.LoginViewModel
import com.example.SIMATS.ui.maternalml.MaternalMlAssessmentScreen
import com.example.SIMATS.ui.maternalml.MaternalMlAssessmentViewModel
import com.example.SIMATS.ui.main.MainScreen
import com.example.SIMATS.ui.main.MainViewModel
import com.example.SIMATS.ui.managedoctors.ManageDoctorsScreen
import com.example.SIMATS.ui.managedoctors.ManageDoctorsViewModel
import com.example.SIMATS.ui.managepatients.ManagePatientsScreen
import com.example.SIMATS.ui.managepatients.ManagePatientsViewModel
import com.example.SIMATS.ui.medicalreports.MedicalReportsScreen
import com.example.SIMATS.ui.medicalreports.MedicalReportsViewModel
import com.example.SIMATS.ui.medication.MedicationRemindersScreen
import com.example.SIMATS.ui.medication.MedicationRemindersViewModel
import com.example.SIMATS.ui.menu.ScreenMenuScreen
import com.example.SIMATS.ui.notifications.NotificationsScreen
import com.example.SIMATS.ui.notifications.NotificationsViewModel
import com.example.SIMATS.ui.nutrition.NutritionPlanScreen
import com.example.SIMATS.ui.nutrition.NutritionPlanViewModel
import com.example.SIMATS.ui.onboarding.OnboardingScreen
import com.example.SIMATS.ui.onboarding.OnboardingViewModel
import com.example.SIMATS.ui.patientadvice.PatientDoctorAdviceScreen
import com.example.SIMATS.ui.patientadvice.PatientDoctorAdviceViewModel
import com.example.SIMATS.ui.patienthealthmonitoring.PatientHealthMonitoringScreen
import com.example.SIMATS.ui.patienthealthmonitoring.PatientHealthMonitoringViewModel
import com.example.SIMATS.ui.patienthistory.PatientHistoryScreen
import com.example.SIMATS.ui.patienthistory.PatientHistoryViewModel
import com.example.SIMATS.ui.patientlist.PatientListScreen
import com.example.SIMATS.ui.patientlist.PatientListViewModel
import com.example.SIMATS.ui.profile.ProfileSetupScreen
import com.example.SIMATS.ui.profile.ProfileSetupViewModel
import com.example.SIMATS.ui.roleselect.RoleSelectScreen
import com.example.SIMATS.ui.signup.SignUpScreen
import com.example.SIMATS.ui.signup.SignUpViewModel
import com.example.SIMATS.ui.splash.SplashScreen
import com.example.SIMATS.ui.splash.SplashViewModel
import com.example.SIMATS.ui.symptom.SymptomLoggerScreen
import com.example.SIMATS.ui.symptom.SymptomLoggerViewModel
import com.example.SIMATS.ui.weight.WeightTrackerScreen
import com.example.SIMATS.ui.weight.WeightTrackerViewModel
import kotlinx.coroutines.flow.firstOrNull
import kotlinx.coroutines.launch

private val PatientScreens: Set<Screen> = setOf(
    Screen.Home,
    Screen.Profile,
    Screen.DueDate,
    Screen.HealthReport,
    Screen.WeightTracker,
    Screen.BloodPressure,
    Screen.MaternalMlAssessment,
    Screen.BabyDevelopment,
    Screen.AiChat,
    Screen.Symptom,
    Screen.Nutrition,
    Screen.Medication,
    Screen.AppointmentsCalendar,
    Screen.MedicalReports,
    Screen.Notifications,
    Screen.PatientDoctorAdvice,
    Screen.PatientEPrescriptions
)

private val DoctorScreens: Set<Screen> = setOf(
    Screen.DoctorDashboard,
    Screen.AssignedPatients,
    Screen.PatientHistory,
    Screen.PatientHealthMonitoring,
    Screen.DoctorAdvice,
    Screen.DoctorSchedule,
    Screen.DoctorAvailability,
    Screen.DoctorProfile,
    Screen.DoctorNotifications,
    Screen.DoctorEPrescription
)

private val AdminScreens: Set<Screen> = setOf(
    Screen.AdminDashboard,
    Screen.AddDoctor,
    Screen.ManageDoctors,
    Screen.ManagePatients,
    Screen.AdminSettings,
    Screen.AdminProfile,
    Screen.AdminNotifications,
    Screen.PharmacyVerification
)

private val AuthScreens: Set<Screen> = setOf(
    Screen.Onboarding,
    Screen.RoleSelect,
    Screen.Login,
    Screen.SignUp
)

private fun rootDashboardForRole(role: UserRole): Screen = when (role) {
    UserRole.PATIENT -> Screen.Home
    UserRole.DOCTOR -> Screen.DoctorDashboard
    UserRole.ADMIN -> Screen.AdminDashboard
}

private fun isRootDashboard(screen: Screen): Boolean =
    screen == Screen.Home || screen == Screen.DoctorDashboard || screen == Screen.AdminDashboard

/**
 * Computes the bottom navigation tab highlight index strictly from the active screen.
 */
fun getSelectedNavIndexForScreen(screen: Screen): Int = when (screen) {
    // Doctor
    Screen.DoctorDashboard, Screen.DoctorProfile, Screen.DoctorNotifications -> 0
    Screen.DoctorDashboard, Screen.DoctorProfile, Screen.DoctorNotifications, Screen.DoctorEPrescription -> 0
    Screen.AssignedPatients, Screen.PatientHistory, Screen.PatientHealthMonitoring -> 1
    Screen.DoctorSchedule, Screen.DoctorAvailability -> 2
    Screen.DoctorAdvice -> 3

    // Patient
    Screen.Home -> 0
    Screen.DueDate, Screen.Symptom, Screen.HealthReport, Screen.WeightTracker, Screen.BloodPressure, Screen.MaternalMlAssessment, Screen.BabyDevelopment -> 1
    Screen.AiChat -> 2
    Screen.AppointmentsCalendar, Screen.Nutrition, Screen.Medication, Screen.MedicalReports, Screen.Notifications, Screen.PatientDoctorAdvice -> 3
    Screen.AppointmentsCalendar, Screen.Nutrition, Screen.Medication, Screen.MedicalReports, Screen.Notifications, Screen.PatientDoctorAdvice, Screen.PatientEPrescriptions -> 3
    Screen.Profile -> 4

    // Admin
    Screen.AdminDashboard, Screen.AdminNotifications -> 0
    Screen.AdminDashboard, Screen.AdminNotifications, Screen.PharmacyVerification -> 0
    Screen.ManageDoctors, Screen.AddDoctor -> 1
    Screen.ManagePatients -> 2
    Screen.AdminSettings, Screen.AdminProfile -> 3

    else -> 0
}

/**
 * Route guard:
 * Prevents cross-role screen access and blocks navigation back to auth/welcome screens while authenticated.
 */
private fun sanitizeScreenForRole(target: Screen): Screen {
    if (!SessionManager.isLoggedIn()) {
        return target
    }
    return when (SessionManager.getUserRole()) {
        UserRole.DOCTOR -> {
            when {
                target == Screen.Notifications -> Screen.DoctorNotifications
                target in PatientScreens || target in AdminScreens || target in AuthScreens -> Screen.DoctorDashboard
                else -> target
            }
        }
        UserRole.PATIENT -> {
            when {
                target in DoctorScreens || target in AdminScreens || target in AuthScreens -> Screen.Home
                else -> target
            }
        }
        UserRole.ADMIN -> {
            when {
                target == Screen.Notifications -> Screen.AdminNotifications
                target in PatientScreens || target in DoctorScreens || target in AuthScreens -> Screen.AdminDashboard
                else -> target
            }
        }
    }
}

@Composable
fun AppNavHost() {
    val activity = LocalContext.current as? Activity
    var currentScreen by remember { mutableStateOf<Screen>(Screen.Splash) }
    val backStack = remember { mutableStateListOf<Screen>() }
    var showExitDialog by remember { mutableStateOf(false) }

    var selectedLoginRole by remember { mutableStateOf(UserRole.PATIENT) }
    var selectedPatientId by remember { mutableStateOf<String?>(SelectedPatientHolder.selectedPatientId) }
    var selectedPatientName by remember { mutableStateOf<String?>(SelectedPatientHolder.selectedPatientName) }
    var selectedScheduleDate by remember { mutableStateOf<String?>(null) }
    var conversationRefreshNonce by remember { mutableStateOf(0L) }

    fun navigateAsRoot(target: Screen) {
        showExitDialog = false
        backStack.clear()
        currentScreen = sanitizeScreenForRole(target)
    }

    fun navigateTo(target: Screen) {
        showExitDialog = false
        val safeTarget = sanitizeScreenForRole(target)
        if (safeTarget == currentScreen) return
        if (isRootDashboard(safeTarget)) {
            backStack.clear()
            currentScreen = safeTarget
            return
        }
        if (currentScreen != Screen.Splash && currentScreen != Screen.NavMenu) {
            if (!SessionManager.isLoggedIn() || currentScreen !in AuthScreens) {
                if (backStack.size >= 30) {
                    backStack.removeAt(0)
                }
                backStack.add(currentScreen)
            }
        }
        currentScreen = safeTarget
    }

    fun navigateBack() {
        if (showExitDialog) {
            showExitDialog = false
            return
        }

        val loggedIn = SessionManager.isLoggedIn()
        val roleRoot = if (loggedIn) rootDashboardForRole(SessionManager.getUserRole()) else null

        if (loggedIn && roleRoot != null && currentScreen == roleRoot) {
            showExitDialog = true
            return
        }

        while (backStack.isNotEmpty()) {
            val previous = backStack.removeAt(backStack.lastIndex)
            if (loggedIn && (previous in AuthScreens || previous == Screen.Splash)) {
                continue
            }
            val safePrev = sanitizeScreenForRole(previous)
            if (safePrev != currentScreen) {
                currentScreen = safePrev
                return
            }
        }

        if (loggedIn && roleRoot != null) {
            if (currentScreen != roleRoot) {
                currentScreen = roleRoot
            } else {
                showExitDialog = true
            }
        } else if (currentScreen == Screen.Login || currentScreen == Screen.SignUp) {
            currentScreen = Screen.RoleSelect
        } else {
            activity?.finish()
        }
    }

    fun onPatientTab(index: Int) {
        when (index) {
            0 -> navigateTo(Screen.Home)
            1 -> navigateTo(Screen.DueDate)
            2 -> navigateTo(Screen.AiChat)
            3 -> navigateTo(Screen.AppointmentsCalendar)
            4 -> navigateTo(Screen.Profile)
        }
    }

    fun onDoctorTab(index: Int) {
        when (index) {
            0 -> navigateTo(Screen.DoctorDashboard)
            1 -> navigateTo(Screen.AssignedPatients)
            2 -> navigateTo(Screen.DoctorSchedule)
            3 -> navigateTo(Screen.DoctorAdvice)
        }
    }

    fun onAdminTab(index: Int) {
        when (index) {
            0 -> navigateTo(Screen.AdminDashboard)
            1 -> navigateTo(Screen.ManageDoctors)
            2 -> navigateTo(Screen.ManagePatients)
            3 -> navigateTo(Screen.AdminSettings)
        }
    }

    LaunchedEffect(Unit) {
        SessionManager.sessionExpiredEvent.collect { expiredRole ->
            SelectedPatientHolder.clear()
            selectedPatientId = null
            selectedPatientName = null
            selectedScheduleDate = null
            selectedLoginRole = expiredRole
            navigateAsRoot(Screen.Login)
        }
    }

    val isSplashScreen = currentScreen == Screen.Splash
    LaunchedEffect(isSplashScreen) {
        if (isSplashScreen) return@LaunchedEffect
        NotificationNavigationHolder.pendingTarget.collect { target ->
            if (SessionManager.isLoggedIn()) {
                val role = SessionManager.getUserRole()
                val currentUserId = SessionManager.getUserId()

                val roleMatches = target.targetRole.isNullOrBlank() ||
                    target.targetRole.equals(role.name, ignoreCase = true)
                val userMatches = target.recipientUserId == null ||
                    target.recipientUserId <= 0 ||
                    target.recipientUserId == currentUserId

                if (!roleMatches || !userMatches) {
                    NotificationNavigationHolder.clear()
                    return@collect
                }

                if (!target.patientId.isNullOrBlank()) {
                    SelectedPatientHolder.selectedPatientId = target.patientId
                    SelectedPatientHolder.selectedPatientName = target.patientName
                    selectedPatientId = target.patientId
                    selectedPatientName = target.patientName
                } else if (SelectedPatientHolder.selectedPatientId != null) {
                    selectedPatientId = SelectedPatientHolder.selectedPatientId
                    selectedPatientName = SelectedPatientHolder.selectedPatientName
                }

                if (!target.appointmentDate.isNullOrBlank()) {
                    selectedScheduleDate = target.appointmentDate
                }

                val destination = when (target.screen.lowercase().trim()) {
                    "appointments", "appointment" ->
                        if (role == UserRole.DOCTOR) Screen.DoctorSchedule else Screen.AppointmentsCalendar
                    "contact_doctor", "patient_doctor_advice", "doctor_advice", "advice", "report_review", "patient_message", "doctor_message", "messages", "message" ->
                        if (role == UserRole.DOCTOR) Screen.DoctorAdvice else Screen.PatientDoctorAdvice
                    "doctor_schedule" ->
                        if (role == UserRole.DOCTOR) Screen.DoctorSchedule else Screen.Home
                    "baby_development", "discovery" ->
                        if (role == UserRole.PATIENT) Screen.BabyDevelopment else rootDashboardForRole(role)
                    "medication", "reminder" ->
                        if (role == UserRole.PATIENT) Screen.Medication else rootDashboardForRole(role)
                    "medical_reports" ->
                        if (role == UserRole.PATIENT) Screen.MedicalReports else rootDashboardForRole(role)
                    "admin_notifications" ->
                        if (role == UserRole.ADMIN) Screen.AdminNotifications else rootDashboardForRole(role)
                    "doctor_notifications" ->
                        if (role == UserRole.DOCTOR) Screen.DoctorNotifications else rootDashboardForRole(role)
                    else -> when (role) {
                        UserRole.PATIENT -> Screen.Notifications
                        UserRole.DOCTOR -> Screen.DoctorNotifications
                        UserRole.ADMIN -> Screen.AdminNotifications
                    }
                }
                navigateTo(destination)
                conversationRefreshNonce = target.nonce
                val notifIdInt = target.notificationId?.toIntOrNull()
                if (notifIdInt != null && notifIdInt > 0) {
                    launch {
                        try {
                            NotificationRepositoryImpl().markAsRead(notifIdInt).firstOrNull()
                        } catch (_: Exception) {}
                    }
                }
                NotificationNavigationHolder.clear()
            }
        }
    }

    LaunchedEffect(currentScreen) {
        val safe = sanitizeScreenForRole(currentScreen)
        if (safe != currentScreen) {
            currentScreen = safe
        }
    }

    val activeScreen = sanitizeScreenForRole(currentScreen)

    val shouldInterceptBack = showExitDialog || (
        activeScreen != Screen.Splash && (
            backStack.isNotEmpty() ||
                SessionManager.isLoggedIn() ||
                activeScreen == Screen.Login ||
                activeScreen == Screen.SignUp
            )
        )

    BackHandler(enabled = shouldInterceptBack) {
        navigateBack()
    }

    when (activeScreen) {
        Screen.NavMenu -> {
            ScreenMenuScreen(
                onNavigateToScreen = { screen ->
                    navigateTo(screen)
                }
            )
        }
        Screen.Splash -> {
            val splashViewModel: SplashViewModel = viewModel()
            SplashScreen(
                viewModel = splashViewModel,
                onNavigateNext = { authState ->
                    when (authState) {
                        is UserAuthState.Authenticated -> {
                            navigateAsRoot(rootDashboardForRole(authState.role))
                        }
                        is UserAuthState.SessionExpired -> {
                            selectedLoginRole = authState.role
                            navigateAsRoot(Screen.Login)
                        }
                        else -> {
                            navigateAsRoot(Screen.Onboarding)
                        }
                    }
                },
                onUseDifferentAccount = {
                    SessionManager.clearSession()
                    SelectedPatientHolder.clear()
                    selectedPatientId = null
                    selectedPatientName = null
                    selectedScheduleDate = null
                    navigateAsRoot(Screen.RoleSelect)
                }
            )
        }
        Screen.Onboarding -> {
            val onboardingViewModel: OnboardingViewModel = viewModel()
            OnboardingScreen(
                viewModel = onboardingViewModel,
                onNavigateToLogin = {
                    SessionManager.setOnboardingCompleted(true)
                    navigateTo(Screen.RoleSelect)
                },
                onGetStartedComplete = {
                    SessionManager.setOnboardingCompleted(true)
                    navigateTo(Screen.RoleSelect)
                }
            )
        }
        Screen.RoleSelect -> {
            RoleSelectScreen(
                onRoleSelected = { role ->
                    selectedLoginRole = role
                    navigateTo(Screen.Login)
                },
                onNavigateBack = {
                    navigateBack()
                }
            )
        }
        Screen.Login -> {
            val loginViewModel: LoginViewModel = viewModel()
            LoginScreen(
                viewModel = loginViewModel,
                role = selectedLoginRole,
                onNavigateBack = {
                    navigateBack()
                },
                onLoginSuccess = { role ->
                    SelectedPatientHolder.clear()
                    selectedPatientId = null
                    selectedPatientName = null
                    selectedScheduleDate = null
                    navigateAsRoot(rootDashboardForRole(role))
                },
                onCreateAccountClick = {
                    navigateTo(Screen.SignUp)
                }
            )
        }
        Screen.SignUp -> {
            val signUpViewModel: SignUpViewModel = viewModel()
            SignUpScreen(
                viewModel = signUpViewModel,
                onNavigateBack = {
                    navigateBack()
                },
                onNavigateToLogin = {
                    navigateBack()
                },
                onRegistrationSuccess = {
                    navigateAsRoot(Screen.Home)
                }
            )
        }
        Screen.Home -> {
            val homeViewModel: HomeViewModel = viewModel()
            LaunchedEffect(currentScreen) {
                homeViewModel.onEvent(HomeUiEvent.OnRetryClicked)
                homeViewModel.refreshProfile()
            }
            HomeScreen(
                viewModel = homeViewModel,
                selectedNavIndex = getSelectedNavIndexForScreen(activeScreen),
                onPregnancyDetailsClick = { navigateTo(Screen.DueDate) },
                onBloodPressureClick = { navigateTo(Screen.BloodPressure) },
                onWeightClick = { navigateTo(Screen.WeightTracker) },
                onMaternalMlAssessmentClick = { navigateTo(Screen.MaternalMlAssessment) },
                onAskAiClick = { navigateTo(Screen.AiChat) },
                onBabyGrowthClick = { navigateTo(Screen.BabyDevelopment) },
                onNutritionClick = { navigateTo(Screen.Nutrition) },
                onNotificationClick = { navigateTo(Screen.Notifications) },
                onProfileClick = { navigateTo(Screen.Profile) },
                onViewAllDailyCareClick = { navigateTo(Screen.Medication) },
                onMedicationClick = { navigateTo(Screen.Medication) },
                onAppointmentClick = { navigateTo(Screen.AppointmentsCalendar) },
                onDoctorAdviceClick = { navigateTo(Screen.PatientDoctorAdvice) },
                onMedicalReportsClick = { navigateTo(Screen.MedicalReports) },
                onEPrescriptionsClick = { navigateTo(Screen.PatientEPrescriptions) },
                onNavTabSelected = ::onPatientTab
            )
        }
        Screen.Profile -> {
            val profileViewModel: ProfileSetupViewModel = viewModel()
            ProfileSetupScreen(
                viewModel = profileViewModel,
                selectedNavIndex = getSelectedNavIndexForScreen(activeScreen),
                onNavigateBack = { navigateBack() },
                onLogoutSuccess = {
                    SelectedPatientHolder.clear()
                    selectedPatientId = null
                    selectedPatientName = null
                    selectedScheduleDate = null
                    navigateAsRoot(Screen.RoleSelect)
                },
                onNavTabSelected = ::onPatientTab
            )
        }
        Screen.DueDate -> {
            val dueDateViewModel: DueDateViewModel = viewModel()
            DueDateScreen(
                viewModel = dueDateViewModel,
                selectedNavIndex = getSelectedNavIndexForScreen(activeScreen),
                onNavigateBack = { navigateBack() },
                onDoctorCardClick = { navigateTo(Screen.PatientDoctorAdvice) },
                onNextVisitClick = { navigateTo(Screen.AppointmentsCalendar) },
                onNotificationClick = { navigateTo(Screen.Notifications) },
                onBabyDevelopmentClick = { navigateTo(Screen.BabyDevelopment) },
                onLogSymptomsClick = { navigateTo(Screen.Symptom) },
                onMaternalMlAssessmentClick = { navigateTo(Screen.MaternalMlAssessment) },
                onNavTabSelected = ::onPatientTab
            )
        }
        Screen.HealthReport -> {
            val healthReportViewModel: HealthReportViewModel = viewModel()
            HealthReportScreen(
                viewModel = healthReportViewModel,
                selectedNavIndex = getSelectedNavIndexForScreen(activeScreen),
                onAddReadingClick = { navigateTo(Screen.BloodPressure) },
                onWeightTrackerClick = { navigateTo(Screen.WeightTracker) },
                onBloodPressureTrackerClick = { navigateTo(Screen.BloodPressure) },
                onSymptomCheckerClick = { navigateTo(Screen.Symptom) },
                onMaternalMlAssessmentClick = { navigateTo(Screen.MaternalMlAssessment) },
                onNotificationClick = { navigateTo(Screen.Notifications) },
                onNavigateBack = { navigateBack() },
                onNavTabSelected = ::onPatientTab
            )
        }
        Screen.MaternalMlAssessment -> {
            val maternalMlViewModel: MaternalMlAssessmentViewModel = viewModel()
            MaternalMlAssessmentScreen(
                viewModel = maternalMlViewModel,
                selectedNavIndex = getSelectedNavIndexForScreen(activeScreen),
                onNavigateBack = { navigateBack() },
                onNotificationClick = { navigateTo(Screen.Notifications) },
                onNavTabSelected = ::onPatientTab
            )
        }
        Screen.WeightTracker -> {
            val weightViewModel: WeightTrackerViewModel = viewModel()
            LaunchedEffect(Unit) {
                weightViewModel.loadWeightData()
            }
            WeightTrackerScreen(
                viewModel = weightViewModel,
                selectedNavIndex = getSelectedNavIndexForScreen(activeScreen),
                onNavigateBack = { navigateBack() },
                onNavTabSelected = ::onPatientTab
            )
        }
        Screen.BloodPressure -> {
            val bpViewModel: BloodPressureViewModel = viewModel()
            LaunchedEffect(Unit) {
                bpViewModel.loadData()
            }
            BloodPressureScreen(
                viewModel = bpViewModel,
                selectedNavIndex = getSelectedNavIndexForScreen(activeScreen),
                onNavigateBack = { navigateBack() },
                onNavTabSelected = ::onPatientTab
            )
        }
        Screen.BabyDevelopment -> {
            val babyViewModel: BabyDevelopmentViewModel = viewModel()
            BabyDevelopmentScreen(
                viewModel = babyViewModel,
                selectedNavIndex = getSelectedNavIndexForScreen(activeScreen),
                onNavigateBack = { navigateBack() },
                onNotificationClick = { navigateTo(Screen.Notifications) },
                onNavTabSelected = ::onPatientTab
            )
        }
        Screen.AiChat -> {
            val aiViewModel: AiChatViewModel = viewModel()
            AiChatScreen(
                viewModel = aiViewModel,
                selectedNavIndex = getSelectedNavIndexForScreen(activeScreen),
                onNavigateBack = { navigateBack() },
                onNavTabSelected = ::onPatientTab
            )
        }
        Screen.Symptom -> {
            val symptomViewModel: SymptomLoggerViewModel = viewModel()
            SymptomLoggerScreen(
                viewModel = symptomViewModel,
                selectedNavIndex = getSelectedNavIndexForScreen(activeScreen),
                onNavigateBack = { navigateBack() },
                onNotificationClick = { navigateTo(Screen.Notifications) },
                onNavTabSelected = ::onPatientTab
            )
        }
        Screen.Nutrition -> {
            val nutritionViewModel: NutritionPlanViewModel = viewModel()
            NutritionPlanScreen(
                viewModel = nutritionViewModel,
                selectedNavIndex = getSelectedNavIndexForScreen(activeScreen),
                onNavigateBack = { navigateBack() },
                onNotificationClick = { navigateTo(Screen.Notifications) },
                onNavTabSelected = ::onPatientTab
            )
        }
        Screen.Medication -> {
            val medicationViewModel: MedicationRemindersViewModel = viewModel()
            MedicationRemindersScreen(
                viewModel = medicationViewModel,
                selectedNavIndex = getSelectedNavIndexForScreen(activeScreen),
                onNavigateBack = { navigateBack() },
                onNavTabSelected = ::onPatientTab
            )
        }
        Screen.AppointmentsCalendar -> {
            val calendarViewModel: AppointmentsCalendarViewModel = viewModel()
            LaunchedEffect(conversationRefreshNonce) {
                if (conversationRefreshNonce > 0L) {
                    calendarViewModel.onEvent(AppointmentsCalendarUiEvent.OnRetryClicked)
                }
            }
            AppointmentsCalendarScreen(
                viewModel = calendarViewModel,
                selectedNavIndex = getSelectedNavIndexForScreen(activeScreen),
                onNavigateBack = { navigateBack() },
                onNotificationClick = { navigateTo(Screen.Notifications) },
                onNavTabSelected = ::onPatientTab
            )
        }
        Screen.MedicalReports -> {
            val reportsViewModel: MedicalReportsViewModel = viewModel()
            MedicalReportsScreen(
                viewModel = reportsViewModel,
                selectedNavIndex = getSelectedNavIndexForScreen(activeScreen),
                onNavigateBack = { navigateBack() },
                onNavTabSelected = ::onPatientTab
            )
        }
        Screen.PatientEPrescriptions -> {
            val ePrescriptionsViewModel: PatientEPrescriptionsViewModel = viewModel()
            PatientEPrescriptionsScreen(
                viewModel = ePrescriptionsViewModel,
                onNavigateBack = { navigateBack() }
            )
        }
        Screen.Notifications -> {
            val notificationsViewModel: NotificationsViewModel = viewModel()
            NotificationsScreen(
                viewModel = notificationsViewModel,
                selectedNavIndex = getSelectedNavIndexForScreen(activeScreen),
                onNavigateBack = { navigateBack() },
                onNotificationClick = { item ->
                    when (item.safeType) {
                        NotificationType.APPOINTMENT -> navigateTo(Screen.AppointmentsCalendar)
                        NotificationType.REMINDER -> navigateTo(Screen.Medication)
                        NotificationType.REPORT_REVIEW -> {
                            if (item.title.contains("advice", ignoreCase = true) ||
                                item.subtitle.contains("advice", ignoreCase = true)
                            ) {
                                navigateTo(Screen.PatientDoctorAdvice)
                            } else {
                                navigateTo(Screen.MedicalReports)
                            }
                        }
                        NotificationType.WEEKLY_DISCOVERY -> navigateTo(Screen.BabyDevelopment)
                    }
                },
                onNavTabSelected = ::onPatientTab
            )
        }
        Screen.PatientDoctorAdvice -> {
            val patientAdviceViewModel: PatientDoctorAdviceViewModel = viewModel()
            LaunchedEffect(conversationRefreshNonce) {
                if (conversationRefreshNonce > 0L) {
                    patientAdviceViewModel.refreshConversationSilently()
                }
            }
            PatientDoctorAdviceScreen(
                viewModel = patientAdviceViewModel,
                selectedNavIndex = getSelectedNavIndexForScreen(activeScreen),
                onNavigateBack = { navigateBack() },
                onNotificationClick = { navigateTo(Screen.Notifications) },
                onNavTabSelected = { index ->
                    when (index) {
                        3 -> navigateTo(Screen.PatientDoctorAdvice)
                        else -> onPatientTab(index)
                    }
                }
            )
        }
        Screen.DoctorNotifications -> {
            val notificationsViewModel: NotificationsViewModel = viewModel()
            DoctorNotificationsScreen(
                viewModel = notificationsViewModel,
                selectedNavIndex = getSelectedNavIndexForScreen(activeScreen),
                onNavigateBack = { navigateBack() },
                onNotificationClick = { item ->
                    when (item.safeType) {
                        NotificationType.APPOINTMENT -> navigateTo(Screen.DoctorSchedule)
                        NotificationType.REPORT_REVIEW, NotificationType.REMINDER -> {
                            if (!item.patientId.isNullOrBlank()) {
                                selectedPatientId = item.patientId
                                selectedPatientName = item.patientName
                                SelectedPatientHolder.selectedPatientId = item.patientId
                                SelectedPatientHolder.selectedPatientName = item.patientName
                            }
                            conversationRefreshNonce = System.nanoTime()
                            navigateTo(Screen.DoctorAdvice)
                        }
                        NotificationType.WEEKLY_DISCOVERY -> navigateTo(Screen.DoctorDashboard)
                    }
                },
                onNavTabSelected = ::onDoctorTab
            )
        }
        Screen.DoctorDashboard -> {
            val doctorViewModel: MainViewModel = viewModel()
            MainScreen(
                viewModel = doctorViewModel,
                selectedNavIndex = getSelectedNavIndexForScreen(activeScreen),
                onLogoutSuccess = {
                    SelectedPatientHolder.clear()
                    selectedPatientId = null
                    selectedPatientName = null
                    selectedScheduleDate = null
                    navigateAsRoot(Screen.RoleSelect)
                },
                onProfileClick = { navigateTo(Screen.DoctorProfile) },
                onViewAssignedPatientsClick = { navigateTo(Screen.AssignedPatients) },
                onScheduleClick = { navigateTo(Screen.DoctorSchedule) },
                onNextAppointmentClick = { navigateTo(Screen.DoctorSchedule) },
                onEPrescriptionClick = { navigateTo(Screen.DoctorEPrescription) },
                onNotificationClick = { navigateTo(Screen.DoctorNotifications) },
                onReviewPatientClick = { patientId, patientName ->
                    selectedPatientId = patientId
                    selectedPatientName = patientName
                    SelectedPatientHolder.selectedPatientId = patientId
                    SelectedPatientHolder.selectedPatientName = patientName
                    SelectedPatientHolder.initialTab = 1
                    navigateTo(Screen.PatientHistory)
                },
                onNavTabSelected = ::onDoctorTab
            )
        }
        Screen.AssignedPatients -> {
            val patientListViewModel: PatientListViewModel = viewModel()
            PatientListScreen(
                viewModel = patientListViewModel,
                selectedNavIndex = getSelectedNavIndexForScreen(activeScreen),
                onNavigateBack = { navigateBack() },
                onPatientClick = { patientId, patientName ->
                    selectedPatientId = patientId
                    selectedPatientName = patientName
                    SelectedPatientHolder.selectedPatientId = patientId
                    SelectedPatientHolder.selectedPatientName = patientName
                    navigateTo(Screen.PatientHistory)
                },
                onNotificationClick = { navigateTo(Screen.DoctorNotifications) },
                onNavTabSelected = ::onDoctorTab
            )
        }
        Screen.PatientHistory -> {
            val activePatientId = selectedPatientId ?: SelectedPatientHolder.selectedPatientId
            val activePatientName = selectedPatientName ?: SelectedPatientHolder.selectedPatientName
            val patientHistoryViewModel: PatientHistoryViewModel = viewModel(
                key = "patient_history_${activePatientId ?: "none"}"
            )
            LaunchedEffect(activePatientId, activePatientName) {
                if (!activePatientId.isNullOrBlank()) {
                    patientHistoryViewModel.setPatientId(activePatientId, activePatientName)
                }
            }
            PatientHistoryScreen(
                viewModel = patientHistoryViewModel,
                selectedNavIndex = getSelectedNavIndexForScreen(activeScreen),
                onNavigateBack = { navigateBack() },
                onOpenHealthMonitoringClick = { navigateTo(Screen.PatientHealthMonitoring) },
                onNotificationClick = { navigateTo(Screen.DoctorNotifications) },
                onNavTabSelected = ::onDoctorTab
            )
        }
        Screen.PatientHealthMonitoring -> {
            val activePatientId = selectedPatientId ?: SelectedPatientHolder.selectedPatientId
            val activePatientName = selectedPatientName ?: SelectedPatientHolder.selectedPatientName
            val healthMonitoringViewModel: PatientHealthMonitoringViewModel = viewModel(
                key = "health_monitoring_${activePatientId ?: "none"}"
            )
            LaunchedEffect(activePatientId, activePatientName) {
                if (!activePatientId.isNullOrBlank()) {
                    healthMonitoringViewModel.setPatientId(activePatientId, activePatientName)
                }
            }
            PatientHealthMonitoringScreen(
                viewModel = healthMonitoringViewModel,
                selectedNavIndex = getSelectedNavIndexForScreen(activeScreen),
                onNavigateBack = { navigateBack() },
                onWriteAdviceClick = { navigateTo(Screen.DoctorAdvice) },
                onNotificationClick = { navigateTo(Screen.DoctorNotifications) },
                onNavTabSelected = ::onDoctorTab
            )
        }
        Screen.DoctorAdvice -> {
            val activePatientId = selectedPatientId ?: SelectedPatientHolder.selectedPatientId
            val activePatientName = selectedPatientName ?: SelectedPatientHolder.selectedPatientName
            val adviceViewModel: DoctorAdviceViewModel = viewModel(
                key = "doctor_advice_${activePatientId ?: "none"}"
            )
            LaunchedEffect(activePatientId, activePatientName, conversationRefreshNonce) {
                if (!activePatientId.isNullOrBlank()) {
                    adviceViewModel.setPatientId(activePatientId, activePatientName)
                    if (conversationRefreshNonce > 0L) {
                        adviceViewModel.refreshConversationOnly()
                    }
                }
            }
            DoctorAdviceScreen(
                viewModel = adviceViewModel,
                selectedNavIndex = getSelectedNavIndexForScreen(activeScreen),
                onNavigateBack = { navigateBack() },
                onNotificationClick = { navigateTo(Screen.DoctorNotifications) },
                onNavTabSelected = ::onDoctorTab
            )
        }
        Screen.DoctorSchedule -> {
            val doctorScheduleViewModel: DoctorScheduleViewModel = viewModel()
            LaunchedEffect(conversationRefreshNonce, selectedScheduleDate) {
                val targetDate = selectedScheduleDate
                if (!targetDate.isNullOrBlank()) {
                    doctorScheduleViewModel.loadSchedule(targetDate)
                    selectedScheduleDate = null
                } else if (conversationRefreshNonce > 0L) {
                    doctorScheduleViewModel.onEvent(DoctorScheduleUiEvent.OnRetryClicked)
                }
            }
            DoctorScheduleScreen(
                viewModel = doctorScheduleViewModel,
                selectedNavIndex = getSelectedNavIndexForScreen(activeScreen),
                onNavigateBack = { navigateBack() },
                onViewRecordClick = { navigateTo(Screen.PatientHistory) },
                onPatientClick = { patientId, patientName ->
                    selectedPatientId = patientId
                    selectedPatientName = patientName
                    SelectedPatientHolder.selectedPatientId = patientId
                    SelectedPatientHolder.selectedPatientName = patientName
                    navigateTo(Screen.PatientHistory)
                },
                onManageAvailabilityClick = { navigateTo(Screen.DoctorAvailability) },
                onNotificationClick = { navigateTo(Screen.DoctorNotifications) },
                onNavTabSelected = ::onDoctorTab
            )
        }
        Screen.DoctorAvailability -> {
            val doctorAvailabilityViewModel: DoctorAvailabilityViewModel = viewModel()
            DoctorAvailabilityScreen(
                viewModel = doctorAvailabilityViewModel,
                onNavigateBack = { navigateBack() },
                onNotificationClick = { navigateTo(Screen.DoctorNotifications) }
            )
        }
        Screen.DoctorProfile -> {
            val doctorProfileViewModel: DoctorProfileViewModel = viewModel()
            DoctorProfileScreen(
                viewModel = doctorProfileViewModel,
                selectedNavIndex = getSelectedNavIndexForScreen(activeScreen),
                onNavigateBack = { navigateBack() },
                onLogoutSuccess = {
                    SelectedPatientHolder.clear()
                    selectedPatientId = null
                    selectedPatientName = null
                    selectedScheduleDate = null
                    navigateAsRoot(Screen.RoleSelect)
                },
                onNavTabSelected = ::onDoctorTab
            )
        }
        Screen.DoctorEPrescription -> {
            val doctorEPrescriptionViewModel: DoctorEPrescriptionViewModel = viewModel()
            DoctorEPrescriptionScreen(
                viewModel = doctorEPrescriptionViewModel,
                onNavigateBack = { navigateBack() }
            )
        }
        Screen.AdminDashboard -> {
            val adminViewModel: AdminDashboardViewModel = viewModel()
            LaunchedEffect(currentScreen) {
                adminViewModel.refreshAdminPhoto()
            }
            AdminDashboardScreen(
                viewModel = adminViewModel,
                selectedNavIndex = getSelectedNavIndexForScreen(activeScreen),
                onManageDoctorsClick = { navigateTo(Screen.ManageDoctors) },
                onManagePatientsClick = { navigateTo(Screen.ManagePatients) },
                onAddDoctorClick = { navigateTo(Screen.AddDoctor) },
                onPharmacyVerificationClick = { navigateTo(Screen.PharmacyVerification) },
                onProfileClick = { navigateTo(Screen.AdminProfile) },
                onNotificationClick = { navigateTo(Screen.AdminNotifications) },
                onNavTabSelected = ::onAdminTab
            )
        }
        Screen.AddDoctor -> {
            val addDoctorViewModel: AddDoctorViewModel = viewModel()
            AddDoctorScreen(
                viewModel = addDoctorViewModel,
                selectedNavIndex = getSelectedNavIndexForScreen(activeScreen),
                onNavigateBack = { navigateBack() },
                onDoctorCreated = {
                    if (backStack.lastOrNull() == Screen.ManageDoctors) {
                        navigateBack()
                    } else {
                        navigateTo(Screen.ManageDoctors)
                    }
                },
                onNotificationClick = { navigateTo(Screen.AdminNotifications) },
                onNavTabSelected = ::onAdminTab
            )
        }
        Screen.ManageDoctors -> {
            val manageDoctorsViewModel: ManageDoctorsViewModel = viewModel()
            ManageDoctorsScreen(
                viewModel = manageDoctorsViewModel,
                selectedNavIndex = getSelectedNavIndexForScreen(activeScreen),
                onNavigateBack = { navigateBack() },
                onAddDoctorClick = { navigateTo(Screen.AddDoctor) },
                onNotificationClick = { navigateTo(Screen.AdminNotifications) },
                onNavTabSelected = ::onAdminTab
            )
        }
        Screen.ManagePatients -> {
            val managePatientsViewModel: ManagePatientsViewModel = viewModel()
            ManagePatientsScreen(
                viewModel = managePatientsViewModel,
                selectedNavIndex = getSelectedNavIndexForScreen(activeScreen),
                onNavigateBack = { navigateBack() },
                onNotificationClick = { navigateTo(Screen.AdminNotifications) },
                onNavTabSelected = ::onAdminTab
            )
        }
        Screen.AdminSettings -> {
            val adminSettingsViewModel: AdminSettingsViewModel = viewModel()
            AdminSettingsScreen(
                viewModel = adminSettingsViewModel,
                selectedNavIndex = getSelectedNavIndexForScreen(activeScreen),
                onNavigateBack = { navigateBack() },
                onProfileClick = { navigateTo(Screen.AdminProfile) },
                onNotificationClick = { navigateTo(Screen.AdminNotifications) },
                onLogoutSuccess = {
                    SelectedPatientHolder.clear()
                    selectedPatientId = null
                    selectedPatientName = null
                    selectedScheduleDate = null
                    navigateAsRoot(Screen.RoleSelect)
                },
                onNavTabSelected = ::onAdminTab
            )
        }
        Screen.AdminProfile -> {
            val adminProfileViewModel: AdminProfileViewModel = viewModel()
            AdminProfileScreen(
                viewModel = adminProfileViewModel,
                selectedNavIndex = getSelectedNavIndexForScreen(activeScreen),
                onNavigateBack = { navigateBack() },
                onLogoutSuccess = {
                    SelectedPatientHolder.clear()
                    selectedPatientId = null
                    selectedPatientName = null
                    selectedScheduleDate = null
                    navigateAsRoot(Screen.RoleSelect)
                },
                onNavTabSelected = ::onAdminTab
            )
        }
        Screen.AdminNotifications -> {
            val notificationsViewModel: NotificationsViewModel = viewModel()
            AdminNotificationsScreen(
                viewModel = notificationsViewModel,
                selectedNavIndex = 0,
                onNavigateBack = { navigateBack() },
                onNavTabSelected = ::onAdminTab
            )
        }
        Screen.PharmacyVerification -> {
            val pharmacyVerificationViewModel: PharmacyVerificationViewModel = viewModel()
            PharmacyVerificationScreen(
                viewModel = pharmacyVerificationViewModel,
                onNavigateBack = { navigateBack() }
            )
        }
    }

    if (showExitDialog) {
        AlertDialog(
            onDismissRequest = { showExitDialog = false },
            title = {
                Text(
                    text = "Exit Momora AI?",
                    fontWeight = FontWeight.Bold,
                    color = MaterialTheme.colorScheme.onSurface
                )
            },
            text = {
                Text(
                    text = "Are you sure you want to exit the app? You will stay signed in.",
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            },
            confirmButton = {
                TextButton(
                    onClick = {
                        showExitDialog = false
                        activity?.finish()
                    }
                ) {
                    Text(
                        text = "Exit",
                        color = Color(0xFFB71C1C),
                        fontWeight = FontWeight.Bold
                    )
                }
            },
            dismissButton = {
                TextButton(
                    onClick = { showExitDialog = false }
                ) {
                    Text(
                        text = "Cancel",
                        fontWeight = FontWeight.SemiBold,
                        color = MaterialTheme.colorScheme.primary
                    )
                }
            }
        )
    }
}
