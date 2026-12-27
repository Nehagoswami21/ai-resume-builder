import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8501';

function buildClientSideResume(jobDescription, personalDetails) {
  const jdWords = (jobDescription || '')
    .toLowerCase()
    .match(/\b[a-z]{4,}\b/g) || [];
  const stop = new Set(['with', 'that', 'this', 'from', 'have', 'will', 'your', 'about', 'work', 'team', 'experience', 'skills', 'required', 'looking']);
  const keywords = [...new Set(jdWords.filter(w => !stop.has(w)))].slice(0, 8);

  const userSkills = (personalDetails.skills || '')
    .split(',')
    .map(s => s.trim())
    .filter(Boolean);

  const expItems = (personalDetails.experience || '')
    .split('\n')
    .map(s => s.trim())
    .filter(Boolean);

  const eduItems = (personalDetails.education || '')
    .split('\n')
    .map(s => s.trim())
    .filter(Boolean);

  const projItems = (personalDetails.projects || '')
    .split('\n')
    .map(s => s.trim())
    .filter(Boolean);

  return {
    summary: `Results-driven professional (${personalDetails.name}) with hands-on experience in ${userSkills.slice(0, 4).join(', ') || 'modern technologies'}. Tailored for roles emphasizing ${keywords.slice(0, 4).join(', ') || 'problem solving and delivery'}.`,
    experience: expItems.length ? expItems : ['Delivered high-impact solutions aligned with business goals.'],
    education: eduItems.length ? eduItems : ['Bachelor’s Degree in Relevant Field'],
    skills: userSkills.length ? userSkills : keywords,
    projects: projItems,
  };
}

class ApiService {
  async generateResume(jobDescription, personalDetails) {
    try {
      const response = await axios.post(
        `${API_BASE_URL}/generate-resume`,
        {
          job_description: jobDescription,
          personal_details: personalDetails,
        },
        { timeout: 6000 }
      );
      return response.data;
    } catch {
      return buildClientSideResume(jobDescription, personalDetails);
    }
  }

  async downloadPDF(resumeData, personalDetails) {
    try {
      const response = await axios.post(
        `${API_BASE_URL}/generate-pdf`,
        {
          resume_data: resumeData,
          personal_details: personalDetails,
        },
        { responseType: 'blob', timeout: 8000 }
      );

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'resume.pdf');
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch {
      window.print();
    }
  }
}

export default new ApiService();
