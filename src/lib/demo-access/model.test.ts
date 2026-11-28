import { describe,it,expect } from 'vitest';
import { DEMO_ROLES,demoPageAllowed,demoHome,isDemoSlug } from './model';
describe('isolated demo role access',()=>{
  it('provides exactly six required identities',()=>expect(DEMO_ROLES.map(r=>r.slug)).toEqual(['owner','admin','manager','marketer','designer','seo']));
  it('does not accept arbitrary identity names',()=>expect(isDemoSlug('superadmin')).toBe(false));
  it('sends the owner to the complete dashboard',()=>expect(demoHome('owner')).toBe('/'));
  it('sends the designer to assigned work',()=>expect(demoHome('designer')).toBe('/workspace'));
  it('blocks billing for every role',()=>{for(const r of DEMO_ROLES) expect(demoPageAllowed('/billing',r.slug)).toBe(false);});
  it('blocks Brand OS for every role',()=>{for(const r of DEMO_ROLES) expect(demoPageAllowed('/brand/dashboard',r.slug)).toBe(false);});
  it('prevents designers opening marketing reports',()=>expect(demoPageAllowed('/my-marketing/reports','designer')).toBe(false));
  it('permits marketers to open reporting',()=>expect(demoPageAllowed('/my-marketing/reports','marketer')).toBe(true));
});
