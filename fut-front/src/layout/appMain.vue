<template>
	<div class="main-wrap">
		<router-view v-slot="{ Component, route }">
			<transition :name="route.meta?.transition || 'fade'" mode="out-in" enter-active-class="fadeIn"
			            leave-active-class="fadeOut" appear>
				<div v-if="Component" :key="$route.name" class="component-wrap" :class="$route.name">	
						<router-view v-if="route.path.split(/\//ig).length > 3"  v-slot="{ Component, route }">
							<router-view v-if="route.path.split(/\//ig).length > 4"></router-view>
							<component v-else :is="Component"></component>
						</router-view>
						<component v-else :is="Component"></component>
				</div>
				<div v-else class="component-wrap" :class="$route.name">
					<component :is="notfound"></component>
				</div>
			</transition>
		</router-view>
	</div>
</template>

<script setup>
import notfound from '@/views/error/notfound'
import { defineComponent } from 'vue';
defineComponent({
	name: 'appView'
})
</script>

<style lang="less" scoped>
.main-wrap {
	flex-grow: 1;
	display: flex;
	overflow: hidden;

	.component-wrap {
		flex-grow: 1;
		display: flex;
		overflow: hidden;
	}
}
</style>
