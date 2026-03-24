
<template>
  <svg :class="svgClass" aria-hidden="true">
    <use :xlink:href="iconName" />
  </svg>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  iconClass: {
		type: String,
	  default: '',
	  required: true
  },
	className: {
		type: String,
		default: ''
	}
})
const iconName = computed(()=>{
	return `#icon-${props.iconClass}`
})
const svgClass = computed(()=>{
	if(props.className) {
		return `svg-icon ${props.className}`
	} else {
		return 'svg-icon'
	}
})
</script>
<style scoped>
.svg-icon {
  display: inline-block;
  width: 1em;
  height: 1em;
  overflow: hidden;
  vertical-align: -0.15em;
  fill: currentColor;
	use {
		width: 16px;
		height: 16px;
	}
}
</style>
