// 通用方法

/**
 * 价格千位符 并保留2位小数
 */
export function priceFixed2(num = 0) {
	num = num - 0;
	if ((typeof num) == 'number' && num == num) {
		return num.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',')
	} else {
		return ""
	}
}