import { describe,it,expect } from 'vitest';
import * as demoModel from './model';
import { ACTIVE_DEMO_ROLES,demoPageAllowed,demoHome,isDemoSlug,isActiveDemoSlug } from './model';
describe('isolated demo role access',()=>{
  it('no longer offers Agency Admin or SEO Specialist',()=>expect(ACTIVE_DEMO_ROLES.map(r=>r.label)).toEqual(['Agency Owner','Manager','Performance Marketer','Designer']));
  it('retired accounts cannot sign in or open pages',()=>{expect(isActiveDemoSlug('admin')).toBe(false);expect(demoPageAllowed('/','seo')).toBe(false);});
  it('does not accept arbitrary identity names',()=>expect(isDemoSlug('superadmin')).toBe(false));
  it('sends the owner to the complete dashboard',()=>expect(demoHome('owner')).toBe('/'));
  it('sends the designer to assigned work',()=>expect(demoHome('designer')).toBe('/workspace'));
  it('Agency Owner can open every Agency OS page, billing and settings included',()=>{for(const p of ['/billing','/settings','/permissions','/team-members','/integrations']) expect(demoPageAllowed(p,'owner')).toBe(true);});
  it('members cannot open owner settings or billing',()=>{for(const r of ['manager','marketer','designer'] as const) for(const p of ['/billing','/permissions','/settings']) expect(demoPageAllowed(p,r)).toBe(false);});
  it('every active member can open Communication Hub and the AI Assistant',()=>{for(const r of ACTIVE_DEMO_ROLES){expect(demoPageAllowed('/communication',r.slug)).toBe(true);expect(demoPageAllowed('/ai',r.slug)).toBe(true);}});
  it('only Agency Owner can open Brand OS',()=>{expect(demoPageAllowed('/brand/dashboard','owner')).toBe(true);expect(demoPageAllowed('/brand','owner')).toBe(true);});
  it('Manager, Marketer, Designer and retired roles cannot open Brand OS',()=>{for(const r of ['manager','marketer','designer','admin','seo'] as const){expect(demoPageAllowed('/brand',r)).toBe(false);expect(demoPageAllowed('/brand/dashboard',r)).toBe(false);}});
  it('prevents designers opening marketing reports',()=>expect(demoPageAllowed('/my-marketing/reports','designer')).toBe(false));
  it('permits marketers to open reporting',()=>expect(demoPageAllowed('/my-marketing/reports','marketer')).toBe(true));
  it('no longer publishes a public demo sign-in role list',()=>{expect('PUBLIC_DEMO_ROLES' in demoModel).toBe(false);expect('isPublicDemoSlug' in demoModel).toBe(false);});
  it('keeps demo role definitions and business identifiers intact',()=>{expect(demoModel.DEMO_ROLES.map(r=>r.slug)).toEqual(['owner','admin','manager','marketer','designer','seo']);expect(demoModel.demoEmail('owner')).toBe('owner@agencyos.demo');expect(demoModel.DEMO_AGENCY_ID).toBe('d3e00000-0000-4000-8000-000000000001');});
});
