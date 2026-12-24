import apiClient from "./client.js";

export async function fetchSubmissions(params = {}) {
  const cleanParams = {};
  if (params.language && params.language !== "all") {
    cleanParams.language = params.language;
  }
  if (params.status && params.status !== "ALL") {
    cleanParams.status = params.status;
  }
  if (params.search?.trim()) {
    cleanParams.search = params.search.trim();
  }
  if (params.mine) {
    cleanParams.mine = "true";
  }
  const { data } = await apiClient.get("/submissions/", { params: cleanParams });
  return data;
}

export async function fetchSubmissionDetail(id) {
  const { data } = await apiClient.get(`/submissions/${id}/`);
  return data;
}

export async function createSubmission(payload) {
  const { data } = await apiClient.post("/submissions/", payload);
  return data;
}

export async function updateSubmissionStatus(id, status) {
  const { data } = await apiClient.patch(`/submissions/${id}/`, { status });
  return data;
}

export async function submitRubric(submissionId, payload) {
  const { data } = await apiClient.post(`/submissions/${submissionId}/rubrics/`, payload);
  return data;
}

export async function updateRubric(submissionId, payload) {
  const { data } = await apiClient.patch(`/submissions/${submissionId}/rubrics/`, payload);
  return data;
}

export async function createInlineComment(submissionId, payload) {
  const { data } = await apiClient.post(`/submissions/${submissionId}/comments/`, payload);
  return data;
}

export async function resolveComment(commentId, isResolved) {
  const { data } = await apiClient.patch(`/comments/${commentId}/resolve/`, {
    is_resolved: isResolved,
  });
  return data;
}
