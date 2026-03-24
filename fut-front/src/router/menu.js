const modules = import.meta.glob('./modules/*.js', { eager: true })

function appRoutes() {
	const routes = []
	console.log('modules', Object.keys(modules))
	Object.keys(modules).forEach(fileName => {
		routes.push(modules[fileName].default)
	})
	routes.sort((a, b) => a.order - b.order)
	return routes
}

export default appRoutes()
