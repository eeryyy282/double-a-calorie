const DEFAULT_TIME_ZONE = 'Asia/Jakarta';

function getJakartaDateString(date = new Date(), timeZone = DEFAULT_TIME_ZONE) {
    const parts = new Intl.DateTimeFormat('en-CA', {
        timeZone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
    }).formatToParts(date);

    const year = parts.find((part) => part.type === 'year').value;
    const month = parts.find((part) => part.type === 'month').value;
    const day = parts.find((part) => part.type === 'day').value;

    return `${year}-${month}-${day}`;
}

function calculateTargetCalories(profile) {
    let bmr = (10 * profile.weight) + (6.25 * profile.height) - (5 * profile.age);

    if (profile.gender === 'L') bmr += 5;
    else bmr -= 161;

    let multiplier = 1.2;
    if (profile.activity === 'sedang') multiplier = 1.55;
    if (profile.activity === 'aktif') multiplier = 1.725;

    const tdee = Math.round(bmr * multiplier);

    if (profile.goal === 'turun') return tdee - 500;
    if (profile.goal === 'naik') return tdee + 300;
    return tdee;
}

function resetDailyCaloriesIfNeeded(user, currentDateStr = getJakartaDateString()) {
    if (!user || typeof user !== 'object') return false;

    if (user.lastResetDate !== currentDateStr) {
        user.caloriesConsumedToday = 0;
        user.lastResetDate = currentDateStr;
        return true;
    }

    return false;
}

module.exports = {
    DEFAULT_TIME_ZONE,
    getJakartaDateString,
    calculateTargetCalories,
    resetDailyCaloriesIfNeeded
};
