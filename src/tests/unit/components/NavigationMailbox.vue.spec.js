/**
 * SPDX-FileCopyrightText: 2022 Nextcloud GmbH and Nextcloud contributors
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { createTestingPinia } from '@pinia/testing'
import { createLocalVue, shallowMount } from '@vue/test-utils'
import { PiniaVuePlugin, setActivePinia } from 'pinia'
import NavigationMailbox from '../../../components/NavigationMailbox.vue'
import Nextcloud from '../../../mixins/Nextcloud.js'
import useMainStore from '../../../store/mainStore.js'

const localVue = createLocalVue()
localVue.use(PiniaVuePlugin)

localVue.mixin(Nextcloud)

describe('NavigationMailbox', () => {
	let store

	beforeEach(() => {
		setActivePinia(createTestingPinia())
		store = useMainStore()

		store.getSubMailboxes = vi.fn().mockReturnValue([])
	})

	/**
	 * Configure store.getSubMailboxes to walk a tree keyed by databaseId.
	 *
	 * @param {object} tree map of mailbox databaseId to its direct child mailboxes
	 */
	function mockMailboxTree(tree) {
		store.getSubMailboxes = vi.fn((id) => tree[id] ?? [])
	}

	it('shows no counter', () => {
		const view = shallowMount(NavigationMailbox, {
			propsData: {
				account: {},
				mailbox: {
					databaseId: 'root',
					unread: 0,
				},
			},
			localVue,
		})

		expect(view.vm.showUnreadCounter).toBe(false)
		expect(view.vm.subCounter).toBe(0)
	})

	it('shows a counter', () => {
		mockMailboxTree({
			root: [{ databaseId: 'a', unread: 0 }],
		})
		const view = shallowMount(NavigationMailbox, {
			propsData: {
				account: {},
				mailbox: {
					databaseId: 'root',
					unread: 3,
				},
			},
			localVue,
		})

		expect(view.vm.showUnreadCounter).toBe(true)
		expect(view.vm.subCounter).toBe(0)
	})

	it('shows a counter for its children', () => {
		mockMailboxTree({
			root: [
				{ databaseId: 'a', unread: 5 },
				{ databaseId: 'b', unread: 2 },
				{ databaseId: 'c', unread: 0 },
			],
		})
		const view = shallowMount(NavigationMailbox, {
			propsData: {
				account: {},
				mailbox: {
					databaseId: 'root',
					unread: 0,
				},
			},
			localVue,
		})

		expect(view.vm.showUnreadCounter).toBe(true)
		expect(view.vm.subCounter).toBe(7)
	})

	it('shows a counter including unread messages of nested subfolders', () => {
		mockMailboxTree({
			root: [
				{ databaseId: 'a', unread: 5 },
				{ databaseId: 'b', unread: 0 },
			],
			a: [
				{ databaseId: 'a1', unread: 0 },
			],
			a1: [
				{ databaseId: 'a1a', unread: 3 },
			],
			b: [
				{ databaseId: 'b1', unread: 2 },
			],
		})
		const view = shallowMount(NavigationMailbox, {
			propsData: {
				account: {},
				mailbox: {
					databaseId: 'root',
					unread: 0,
				},
			},
			localVue,
		})

		// 5 (a) + 0 (a1) + 3 (a1a) + 0 (b) + 2 (b1) = 10
		expect(view.vm.showUnreadCounter).toBe(true)
		expect(view.vm.subCounter).toBe(10)
	})

	it('allows rename with no ACLs set', () => {
		const view = shallowMount(NavigationMailbox, {
			propsData: {
				account: {},
				mailbox: {
					myAcls: undefined,
				},
			},
			localVue,
		})

		expect(view.vm.hasRenameAcl).toBe(true)
	})

	it('allows rename with missing ACLs on parent', () => {
		store.getParentMailbox = vi.fn().mockReturnValue({
			myAcls: undefined,
		})
		const view = shallowMount(NavigationMailbox, {
			propsData: {
				account: {},
				mailbox: {
					myAcls: 'x',
				},
			},
			localVue,
		})

		expect(view.vm.hasRenameAcl).toBe(true)
	})

	it('allows rename with x ACL right', () => {
		const view = shallowMount(NavigationMailbox, {
			propsData: {
				account: {},
				mailbox: {
					myAcls: 'x',
				},
			},
			localVue,
		})

		expect(view.vm.hasRenameAcl).toBe(true)
	})

	it('disallows rename without x ACL right', () => {
		const view = shallowMount(NavigationMailbox, {
			propsData: {
				account: {},
				mailbox: {
					myAcls: 's',
				},
			},
			localVue,
		})

		expect(view.vm.hasRenameAcl).toBe(false)
	})

	it('disallows rename without k ACL right on parent', () => {
		store.getParentMailbox = vi.fn().mockReturnValue({
			myAcls: 'x',
		})

		const view = shallowMount(NavigationMailbox, {
			propsData: {
				account: {},
				mailbox: {
					myAcls: 'x',
				},
			},
			localVue,
		})

		expect(view.vm.hasRenameAcl).toBe(false)
	})

	it('allows rename with k ACL right on parent', () => {
		const view = shallowMount(NavigationMailbox, {
			propsData: {
				account: {},
				mailbox: {
					myAcls: 'x',
				},
			},
			localVue,
		})

		expect(view.vm.hasRenameAcl).toBe(true)
	})

	it('allows toggling seen flag without ACLs', () => {
		const view = shallowMount(NavigationMailbox, {
			propsData: {
				account: {},
				mailbox: {
					myAcls: undefined,
				},
			},
			localVue,
		})

		expect(view.vm.hasSeenAcl).toBe(true)
	})

	it('disallows toggling seen flag without s ACL right', () => {
		const view = shallowMount(NavigationMailbox, {
			propsData: {
				account: {},
				mailbox: {
					myAcls: 'x',
				},
			},
			localVue,
		})

		expect(view.vm.hasSeenAcl).toBe(false)
	})

	it('allows toggling seen flag with s ACL right', () => {
		const view = shallowMount(NavigationMailbox, {
			propsData: {
				account: {},
				mailbox: {
					myAcls: 's',
				},
			},
			localVue,
		})

		expect(view.vm.hasSeenAcl).toBe(true)
	})
	it('allows toggling submailbox action without ACLs', () => {
		const view = shallowMount(NavigationMailbox, {
			propsData: {
				account: {},
				mailbox: {
					myAcls: undefined,
				},
			},
			localVue,
		})

		expect(view.vm.hasSubmailboxActionAcl).toBe(true)
	})
	it('disallows toggling submailbox action without k ACL right', () => {
		const view = shallowMount(NavigationMailbox, {
			propsData: {
				account: {},
				mailbox: {
					myAcls: 'x',
				},
			},
			localVue,
		})

		expect(view.vm.hasSubmailboxActionAcl).toBe(false)
	})
	it('allows toggling submailbox action with k ACL right', () => {
		const view = shallowMount(NavigationMailbox, {
			propsData: {
				account: {},
				mailbox: {
					myAcls: 'k',
				},
			},
			localVue,
		})

		expect(view.vm.hasSubmailboxActionAcl).toBe(true)
	})

	it('allows toggling delete action without ACLs', () => {
		const view = shallowMount(NavigationMailbox, {
			propsData: {
				account: {},
				mailbox: {
					myAcls: undefined,
				},
			},
			localVue,
		})

		expect(view.vm.hasDeleteAcl).toBe(true)
	})
	it('disallows toggling delete action without x ACL right', () => {
		const view = shallowMount(NavigationMailbox, {
			propsData: {
				account: {},
				mailbox: {
					myAcls: 's',
				},
			},
			localVue,
		})

		expect(view.vm.hasDeleteAcl).toBe(false)
	})
	it('allows toggling delete action with x ACL right', () => {
		const view = shallowMount(NavigationMailbox, {
			propsData: {
				account: {},
				mailbox: {
					myAcls: 'x',
				},
			},
			localVue,
		})

		expect(view.vm.hasDeleteAcl).toBe(true)
	})
})
