<!--
  - SPDX-FileCopyrightText: 2026 Nextcloud GmbH and Nextcloud contributors
  - SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
	<div>
		<input
			id="syncSubfolders"
			v-model="syncSubfolders"
			type="checkbox">
		<label for="syncSubfolders">
			{{ t('mail', 'Sync all folders in the background by default') }}
		</label>
		<p class="settings-hint">
			{{ t('mail', 'New folders detected on the server will be synced automatically. Folders that already existed before enabling this setting need to be enabled individually.') }}
		</p>
	</div>
</template>

<script>
import { mapStores } from 'pinia'
import Logger from '../logger.js'
import useMainStore from '../store/mainStore.js'

export default {
	name: 'SyncSettings',
	props: {
		account: {
			type: Object,
			required: true,
		},
	},

	data() {
		return {
			syncSubfolders: this.account.syncSubfolders,
		}
	},

	computed: {
		...mapStores(useMainStore),
	},

	watch: {
		syncSubfolders(val, oldVal) {
			this.mainStore.patchAccount({
				account: this.account,
				data: {
					syncSubfolders: val,
				},
			})
				.then(() => {
					Logger.info(`Sync all folders by default ${val ? 'enabled' : 'disabled'}`)
				})
				.catch((error) => {
					Logger.error(`could not ${val ? 'enable' : 'disable'} sync all folders by default`, { error })
					this.syncSubfolders = oldVal
					throw error
				})
		},
	},
}
</script>

<style lang="scss" scoped>
label {
	padding-inline-end: 12px;
}

div {
	display: flex;
	flex-direction: column;
}

.settings-hint {
	margin-top: var(--default-grid-baseline);
	color: var(--color-text-maxcontrast);
}
</style>
