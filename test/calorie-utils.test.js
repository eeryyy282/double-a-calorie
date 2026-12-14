const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const {
    calculateTargetCalories,
    getJakartaDateString,
    resetDailyCaloriesIfNeeded
} = require('../src/calorie-utils');

describe('calculateTargetCalories', () => {
    it('calculates Mifflin-St Jeor target calories for male (L) across goals', () => {
        const baseMale = {
            weight: 70,
            height: 175,
            age: 25,
            gender: 'L',
            activity: 'jarang'
        };

        assert.equal(calculateTargetCalories({ ...baseMale, goal: 'turun' }), 1509);
        assert.equal(calculateTargetCalories({ ...baseMale, goal: 'jaga' }), 2009);
        assert.equal(calculateTargetCalories({ ...baseMale, goal: 'naik' }), 2309);
    });

    it('calculates Mifflin-St Jeor target calories for male (L) across activity levels', () => {
        const baseMale = {
            weight: 70,
            height: 175,
            age: 25,
            gender: 'L',
            goal: 'jaga'
        };

        assert.equal(calculateTargetCalories({ ...baseMale, activity: 'sedang' }), 2594);
        assert.equal(calculateTargetCalories({ ...baseMale, activity: 'aktif' }), 2887);
    });

    it('calculates Mifflin-St Jeor target calories for female (P) across goals', () => {
        const baseFemale = {
            weight: 55,
            height: 160,
            age: 25,
            gender: 'P',
            activity: 'jarang'
        };

        assert.equal(calculateTargetCalories({ ...baseFemale, goal: 'turun' }), 1017);
        assert.equal(calculateTargetCalories({ ...baseFemale, goal: 'jaga' }), 1517);
        assert.equal(calculateTargetCalories({ ...baseFemale, goal: 'naik' }), 1817);
    });

    it('calculates Mifflin-St Jeor target calories for female (P) across activity levels', () => {
        const baseFemale = {
            weight: 55,
            height: 160,
            age: 25,
            gender: 'P',
            goal: 'jaga'
        };

        assert.equal(calculateTargetCalories({ ...baseFemale, activity: 'sedang' }), 1959);
        assert.equal(calculateTargetCalories({ ...baseFemale, activity: 'aktif' }), 2180);
    });
});

describe('getJakartaDateString', () => {
    it('formats dates as YYYY-MM-DD in Asia/Jakarta (UTC+7)', () => {
        // 2026-12-13 18:30:00 UTC is 2026-12-14 01:30:00 WIB
        assert.equal(
            getJakartaDateString(new Date('2026-12-13T18:30:00.000Z')),
            '2026-12-14'
        );
        // 2026-12-13 16:59:59 UTC is 2026-12-13 23:59:59 WIB
        assert.equal(
            getJakartaDateString(new Date('2026-12-13T16:59:59.000Z')),
            '2026-12-13'
        );
    });
});

describe('resetDailyCaloriesIfNeeded', () => {
    it('resets caloriesConsumedToday to 0 and updates lastResetDate on a new day', () => {
        const user = {
            name: 'Budi',
            caloriesConsumedToday: 1450,
            lastResetDate: '2026-12-13'
        };

        const didReset = resetDailyCaloriesIfNeeded(user, '2026-12-14');

        assert.equal(didReset, true);
        assert.equal(user.caloriesConsumedToday, 0);
        assert.equal(user.lastResetDate, '2026-12-14');
    });

    it('resets caloriesConsumedToday and initializes lastResetDate for legacy users without lastResetDate', () => {
        const user = {
            name: 'Siti',
            caloriesConsumedToday: 800
        };

        const didReset = resetDailyCaloriesIfNeeded(user, '2026-12-14');

        assert.equal(didReset, true);
        assert.equal(user.caloriesConsumedToday, 0);
        assert.equal(user.lastResetDate, '2026-12-14');
    });

    it('does not reset caloriesConsumedToday when already on the same day', () => {
        const user = {
            name: 'Budi',
            caloriesConsumedToday: 950,
            lastResetDate: '2026-12-14'
        };

        const didReset = resetDailyCaloriesIfNeeded(user, '2026-12-14');

        assert.equal(didReset, false);
        assert.equal(user.caloriesConsumedToday, 950);
        assert.equal(user.lastResetDate, '2026-12-14');
    });
});
