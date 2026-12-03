/**
 * 姓名：刘恒湘    学号：24001010131    时间：2026-11-30
 * 文件：js/wechat-contacts.js
 * 说明：通讯录与联系人资料页逻辑（按首字母分组、搜索、右侧资料卡、发起聊天）
 *       contacts.html 与 contact.html 共用，通过 body[data-mode] 区分展示详略
 */
(function () {
  'use strict';

  const LHX = window.LHX;
  const W = window.LHXW;
  const mode = document.body.dataset.mode || 'preview';
  const $ = (id) => document.getElementById(id);

  let contacts = [];
  let activeId = 0;

  function init() {
    $('wxContactSearch').addEventListener('input', LHX.debounce(renderList, 120));
    const manage = $('wxContactManage');
    if (manage) manage.addEventListener('click', () => LHX.toast('通讯录管理为界面演示功能'));
    load();
  }

  async function load() {
    try {
      const data = await LHX.fetch('/contacts');
      contacts = data.list;
      const countEl = $('wxContactCount');
      if (countEl) countEl.textContent = String(data.total);
      const wanted = Number(new URLSearchParams(location.search).get('id'));
      const target = contacts.find((item) => item.id === wanted);
      renderList();
      if (target) open(target.id);
    } catch (error) {
      $('wxContactList').innerHTML = W.emptyHtml('无法加载通讯录', error.message);
    }
  }

  function groupEntriesHtml() {
    return `
      <div class="lhx-wx-contact-group" data-group="新的朋友">
        <span class="lhx-wx-contact-group__icon lhx-wx-contact-group__icon--green">${W.icon('contacts')}</span>
        <span class="lhx-wx-contact-group__name">新的朋友</span>
      </div>
      <div class="lhx-wx-contact-group" data-group="公众号、服务号">
        <span class="lhx-wx-contact-group__icon lhx-wx-contact-group__icon--blue">${W.icon('read')}</span>
        <span class="lhx-wx-contact-group__name">公众号、服务号</span>
        <span class="lhx-wx-contact-group__count">62</span>
      </div>
      <div class="lhx-wx-contact-group" data-group="企业微信联系人">
        <span class="lhx-wx-contact-group__icon lhx-wx-contact-group__icon--gray">${W.icon('contacts')}</span>
        <span class="lhx-wx-contact-group__name">企业微信联系人</span>
        <span class="lhx-wx-contact-group__count">11</span>
      </div>
      <div class="lhx-wx-contact-group" data-group="我的企业">
        <span class="lhx-wx-contact-group__icon lhx-wx-contact-group__icon--gray">${W.icon('group')}</span>
        <span class="lhx-wx-contact-group__name">我的企业</span>
        <span class="lhx-wx-contact-group__count">1</span>
      </div>
      <div class="lhx-wx-contact-group" data-group="联系人">
        <span class="lhx-wx-contact-group__icon lhx-wx-contact-group__icon--green">${W.icon('contacts')}</span>
        <span class="lhx-wx-contact-group__name">联系人</span>
        <span class="lhx-wx-contact-group__count">${contacts.length}</span>
      </div>`;
  }

  function renderList() {
    const keyword = $('wxContactSearch').value.trim();
    const list = keyword
      ? contacts.filter((item) => item.displayName.includes(keyword) || item.wechatId.includes(keyword))
      : contacts;

    if (!list.length) {
      $('wxContactList').innerHTML = W.emptyHtml('未找到联系人', '换个关键词试试');
      return;
    }

    const starred = list.filter((item) => item.starred);
    const normal = list.filter((item) => !item.starred);
    const letters = [...new Set(normal.map((item) => item.letter))].sort();

    let html = '';
    if (!keyword) html += groupEntriesHtml();
    if (starred.length) html += `<div class="lhx-wx-letter">星标朋友</div>${starred.map(itemHtml).join('')}`;
    letters.forEach((letter) => {
      const group = normal.filter((item) => item.letter === letter);
      html += `<div class="lhx-wx-letter">${W.escape(letter)}</div>${group.map(itemHtml).join('')}`;
    });
    $('wxContactList').innerHTML = html;

    $('wxContactList').querySelectorAll('[data-group]').forEach((el) => {
      el.addEventListener('click', () => LHX.toast(`${el.dataset.group}（界面演示）`));
    });
    $('wxContactList').querySelectorAll('[data-id]').forEach((el) => {
      el.addEventListener('click', () => open(Number(el.dataset.id)));
    });
  }

  function itemHtml(contact) {
    const star = contact.starred ? W.sprite('star', 'lhx-wx-contact__star') : '';
    return `<div class="lhx-wx-contact${contact.id === activeId ? ' is-active' : ''}" data-id="${contact.id}">
      <img src="${LHX.asset(contact.avatar)}" alt="${W.escape(contact.displayName)}">
      <span class="lhx-wx-contact__name">${W.escape(contact.displayName)}</span>
      ${star}
    </div>`;
  }

  async function open(id) {
    activeId = id;
    $('wxContactList').querySelectorAll('[data-id]').forEach((el) => {
      el.classList.toggle('is-active', Number(el.dataset.id) === id);
    });
    if (mode === 'detail') history.replaceState(null, '', `contact.html?id=${id}`);

    try {
      const contact = await LHX.fetch(`/contacts/${id}`);
      $('wxContactPanel').innerHTML = mode === 'detail' ? detailHtml(contact) : previewHtml(contact);
      bindPanel();
    } catch (error) {
      $('wxContactPanel').innerHTML = W.emptyHtml('无法加载资料', error.message);
    }
  }

  function rowHtml(label, value) {
    if (!value) return '';
    return `<div class="lhx-wx-profile-row"><dt>${W.escape(label)}</dt><dd>${value}</dd></div>`;
  }

  function tagsHtml(tags) {
    if (!tags || !tags.length) return '';
    return `<span class="lhx-wx-tags">${tags.map((tag) => `<span class="lhx-wx-tag">${W.escape(tag)}</span>`).join('')}</span>`;
  }

  function baseRows(contact) {
    const isGroup = contact.kind === 'group';
    return [
      rowHtml('备注', W.escape(contact.remark || '')),
      rowHtml('微信号', W.escape(contact.wechatId)),
      isGroup ? rowHtml('群成员', `${contact.memberCount} 人`) : rowHtml('地区', W.escape(contact.region || '')),
      rowHtml('标签', tagsHtml(contact.tags)),
      rowHtml('个性签名', W.escape(contact.signature || '')),
      rowHtml('来源', isGroup ? '群聊' : '通过微信号添加'),
    ].join('');
  }

  function actionsHtml(contact, primaryClass) {
    return `<div class="lhx-wx-profile-card__actions">
      <button class="lhx-wx-btn ${primaryClass || ''}" type="button" data-chat="${contact.id}">${W.icon('chat')}发消息</button>
      <button class="lhx-wx-btn lhx-wx-btn--ghost" type="button" data-call="1">${W.icon('phone')}音视频通话</button>
      ${mode === 'preview' ? `<a class="lhx-wx-btn lhx-wx-btn--line" href="contact.html?id=${contact.id}">完整资料</a>` : ''}
    </div>`;
  }

  function previewHtml(contact) {
    const name = contact.displayName;
    return `<div class="lhx-wx-profile-card">
      <div class="lhx-wx-profile-card__top">
        <img src="${LHX.asset(contact.avatar)}" alt="${W.escape(name)}">
        <div>
          <div class="lhx-wx-profile-card__name">${W.escape(name)}</div>
          <div class="lhx-wx-profile-card__sub">${contact.kind === 'group' ? `群聊 · ${contact.memberCount} 人` : `微信号：${W.escape(contact.wechatId)}`}</div>
        </div>
      </div>
      <dl class="lhx-wx-profile-card__rows">
        ${rowHtml('地区', W.escape(contact.region || ''))}
        ${rowHtml('标签', tagsHtml(contact.tags))}
        ${rowHtml('个性签名', W.escape(contact.signature || ''))}
      </dl>
      ${actionsHtml(contact)}
    </div>`;
  }

  function detailHtml(contact) {
    const groups = (contact.commonGroups || []).map((group) => `
      <img src="${LHX.asset(group.avatar)}" alt="${W.escape(group.nickname)}" title="${W.escape(group.nickname)}">`).join('');
    return `<div class="lhx-wx-profile-card">
      <div class="lhx-wx-profile-card__top">
        <img src="${LHX.asset(contact.avatar)}" alt="${W.escape(contact.displayName)}">
        <div>
          <div class="lhx-wx-profile-card__name">${W.escape(contact.displayName)}</div>
          <div class="lhx-wx-profile-card__sub">${contact.kind === 'group' ? `群聊 · ${contact.memberCount} 人` : `昵称：${W.escape(contact.nickname)}`}</div>
        </div>
      </div>
      <dl class="lhx-wx-profile-card__rows">
        ${baseRows(contact)}
        ${rowHtml('电话', W.escape(contact.phone || ''))}
        ${rowHtml('邮箱', W.escape(contact.email || ''))}
      </dl>
      ${groups ? `<div class="lhx-wx-profile-row"><dt>共同群聊</dt><dd><div class="lhx-wx-profile-card__groups">${groups}</div></dd></div>` : ''}
      ${actionsHtml(contact)}
    </div>`;
  }

  function bindPanel() {
    document.querySelectorAll('[data-chat]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        btn.disabled = true;
        try {
          const data = await LHX.fetch('/conversations', {
            method: 'POST',
            body: JSON.stringify({ contactId: Number(btn.dataset.chat) }),
          });
          location.href = `chat.html?id=${data.id}`;
        } catch (error) {
          LHX.toast(error.message, 'error');
          btn.disabled = false;
        }
      });
    });
    document.querySelectorAll('[data-call]').forEach((btn) => {
      btn.addEventListener('click', () => LHX.toast('音视频通话为界面演示功能'));
    });
  }

  document.addEventListener('DOMContentLoaded', init);
})();
