import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { scheduleDates, scheduleCalendar, startSchedule } from '../src/scripts/family-schedule.js';

const plan = {days:[1,3,5],time:'18:00',minutes:10,alarm:true};
const key = 'bukwosha_schedule_v1';

test('Four local weeks include today only before the start time, across a year boundary', () => {
  const dates = scheduleDates(plan, new Date(2024,11,30,17,59));
  assert.equal(dates.length,12);
  assert.deepEqual(dates.map(d=>d.weekday),[1,3,5,1,3,5,1,3,5,1,3,5]);
  assert.equal(dates[0].day.getDate(),30);
  assert.equal(dates[1].day.getFullYear(),2025);
  assert.equal(dates.at(-1).day.getDate(),24);
  const later = scheduleDates(plan, new Date(2024,11,30,18,0));
  assert.equal(later[0].day.getDate(),1);
  assert.equal(later.at(-1).day.getDate(),27);
  assert.equal(later.length,12);
  assert.equal(new Set(later.map(r=>r.idea)).size,12);
});

test('One session per selected day, including leap day and Sunday', () => {
  const rows = scheduleDates({...plan,days:[7,4,7]},new Date(2024,1,29,8));
  assert.equal(rows.length,8);
  assert.equal(rows[0].day.getDate(),29);
  assert.equal(rows[1].weekday,7);
  assert.equal(rows[1].day.getDate(),3);
  for (const invalid of [{days:[]},{days:[8]},{time:'24:00'},{time:'00:61'},{minutes:30},{alarm:'true'}]) {
    assert.deepEqual(scheduleDates({...plan,...invalid}),[]);
    assert.equal(scheduleCalendar({...plan,...invalid}),'');
  }
});

test('Calendar has floating local starts, short reminders, escaped UTF-8 and no account data', () => {
  const now = new Date(2026,2,5,14);
  const text = scheduleCalendar({...plan,days:[1,2,3,4,5,6,7],time:'23:55',minutes:15},now);
  assert.ok(text.startsWith('BEGIN:VCALENDAR\r\nVERSION:2.0\r\n'));
  assert.ok(text.endsWith('END:VCALENDAR\r\n'));
  assert.doesNotMatch(text.replaceAll('\r\n',''),/[\r\n]/);
  for (const line of text.split('\r\n')) assert.ok(Buffer.byteLength(line)<=75,line);
  const events = text.replaceAll('\r\n ','').split('BEGIN:VEVENT\r\n').slice(1);
  assert.equal(events.length,28);
  assert.equal(new Set(events.map(e=>e.split('\r\n')[0])).size,28);
  assert.match(events[0],/DTSTART:20260305T235500\r\n/);
  assert.match(events.at(-1),/DTSTART:20260401T235500\r\n/);
  assert.match(events.join(''),/Расскажите\\, о чём мечтает облако\./);
  for (const e of events) {
    assert.match(e,/DTSTAMP:\d{8}T\d{6}Z\r\n/);
    assert.match(e,/DURATION:PT15M\r\n/);
    assert.match(e,/BEGIN:VALARM\r\nACTION:DISPLAY\r\nTRIGGER:-PT10M\r\n/);
    assert.ok(e.includes('\r\nURL:https://bukwosha.ru/roditelyam/#login\r\n'));
    assert.doesNotMatch(e,/mailto:|ATTENDEE|ORGANIZER|TZID|account_key/i);
  }
  assert.doesNotMatch(scheduleCalendar({...plan,alarm:false},now),/VALARM|TRIGGER/);
});

function mount(t,url='https://bukwosha.ru/raspisanie-zanyatiy/') {
  const {window} = new JSDOM('<main><div data-family-schedule></div></main>',{url});
  t.after(()=>window.close());
  const doc = window.document;
  const one = s=>doc.querySelector(s);
  const root = one('[data-family-schedule]');
  const render = () => startSchedule(root);
  render();
  return {window,doc,one,root,render};
}

test('Day and time selection, storage opt-in, reload and opting out', t => {
  const {window,one,root,render} = mount(t);
  const time = one('[data-schedule-time]');
  render();
  assert.equal(one('[data-schedule-time]'),time);
  assert.equal(root.querySelectorAll('li').length,12);
  for(const day of [1,3,5]) one('[data-schedule-day="'+day+'"]').click();
  assert.ok(one('[data-schedule-download]').disabled);
  assert.ok(one('[data-schedule-print]').disabled);
  one('[data-schedule-day="7"]').click();
  time.value = '';
  time.dispatchEvent(new window.Event('input'));
  assert.ok(one('[data-schedule-print]').disabled);
  time.value = '12:34';
  time.dispatchEvent(new window.Event('change'));
  assert.equal(root.querySelectorAll('li').length,4);
  assert.equal(one('[data-schedule-download]').disabled,false);
  one('[data-minutes="5"]').click();
  one('[data-schedule-alarm]').click();
  assert.equal(window.localStorage.length,0);
  one('[data-schedule-remember]').click();
  assert.deepEqual(JSON.parse(window.localStorage.getItem(key)),{days:[7],time:'12:34',minutes:5,alarm:false});
  one('[data-minutes="15"]').click();
  root.replaceChildren();
  render();
  assert.ok(one('[data-schedule-remember]').checked);
  assert.equal(one('[data-minutes="15"]').getAttribute('aria-pressed'),'true');
  assert.equal(one('[data-schedule-time]').value,'12:34');
  one('[data-schedule-remember]').click();
  assert.equal(window.localStorage.length,0);
});

test('Blocked storage still allows local downloads and a single print sheet', t => {
  const {window,one,doc} = mount(t,'about:blank');
  one('[data-schedule-remember]').click();
  assert.equal(one('[data-schedule-remember]').checked,false);
  assert.match(one('[data-schedule-status]').textContent,/Браузер/);
  let downloaded,printed;
  window.URL.createObjectURL = blob => {
    downloaded = blob.type;
    return 'blob:test';
  };
  doc.addEventListener('click',event=>{
    if (event.target.tagName==='A') {
      event.preventDefault();
      downloaded += ' '+event.target.download;
    }
  });
  assert.equal(downloaded,undefined);
  one('[data-schedule-download]').click();
  assert.equal(downloaded,'text/calendar;charset=utf-8 bukwosha-4-weeks.ics');
  assert.equal(one('a[download]'),null);
  window.print = () => {
    printed = doc.querySelectorAll('body.schedule-printing > .schedule-print-sheet tbody tr i').length;
    window.dispatchEvent(new window.Event('afterprint'));
  };
  one('[data-schedule-print]').click();
  assert.equal(printed,12);
  assert.equal(one('.schedule-print-sheet'),null);
  assert.equal(one('body.schedule-printing'),null);
});
