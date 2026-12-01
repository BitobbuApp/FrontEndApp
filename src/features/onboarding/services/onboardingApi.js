import apiClient from '@/api/axiosClient';

export const onboardingApi = {
    async getStatus() {
        const res = await apiClient.get('/onboarding-status');
        return Array.isArray(res) ? res : (res?.data || []);
    },

    async saveProgress({ module_name, status, last_step = 0, is_replay = false }) {
        const res = await apiClient.put('/onboarding-status/progress', {
            module_name,
            status,
            last_step,
            is_replay,
        });
        return res?.data ?? res;
    },

    async completeModule(module_name) {
        const res = await apiClient.post('/onboarding-status/complete', { module_name });
        return res?.data ?? res;
    },
};

