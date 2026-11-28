import { phases } from './roadmap.mjs';

export const memberRepository = 'https://github.com/xingcheng-plan/xingcheng-plan';
export const laboratoryUrl = 'https://eagle.zju.edu.cn/';
export const aboutLinks = [
  { href: '/about/', label: '项目介绍' },
  { href: '/about/approach/', label: '学习理念' },
];
export const learningLinks = [
  { href: '/learn/', label: '路线概览' },
  ...phases.map(phase => ({ href: `/learn/${phase.number}/`, label: phase.title })),
];
export const eventLinks = [
  { href: '/events/', label: '全部活动' },
  { href: '/events/recordings/', label: '现场录像' },
];
export const practiceLinks = [{ href: '/practice/', label: '项目实践' }];
export const teamLinks = [{ href: '/team/', label: '团队生活' }];
export const memberLinks = [{ href: '/members/', label: '资料入口' }];
export const siteNavigation = [
  { href: '/', label: '首页' },
  { href: '/about/', label: '关于星程', children: aboutLinks },
  { href: '/learn/', label: '学习路线', children: learningLinks },
  { href: '/events/', label: '活动记录', children: eventLinks },
  { href: '/practice/', label: '项目实践' },
  { href: '/team/', label: '团队生活' },
  { href: '/members/', label: '成员资料' },
  { href: laboratoryUrl, label: '实验室主页', external: true },
];
