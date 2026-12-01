// 관리자 API (서버에서 관리자 계정인지 매번 확인해요)
import { apiCall } from './records.js';

const post = (path, data = {}) => apiCall(path, { method: 'POST', body: JSON.stringify(data) });

export const adminSummary = () => apiCall('/admin/summary');
export const adminInquiries = (status = 'received') => apiCall(`/admin/inquiries?status=${status}`);
export const answerInquiry = (id, answer) => post(`/admin/inquiries/${id}/answer`, { answer });
export const adminNotices = () => apiCall('/admin/notices');
export const saveNotice = (n) => post(n.id ? `/admin/notices/${n.id}` : '/admin/notices', { title: n.title, body: n.body, pinned: !!n.pinned });
export const deleteNotice = (id) => post(`/admin/notices/${id}/delete`);
export const adminPosts = (filter = 'reported') => apiCall(`/admin/posts?filter=${filter}`);
export const moderatePost = (id, action) => post(`/admin/posts/${id}/${action}`); // hide | restore | delete
