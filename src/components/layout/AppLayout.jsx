import { Outlet } from "react-router-dom"
import Headers from "../UI/Headers"
import Footers from "../UI/Footers"
import { memo } from "react"

const AppLayout = memo(() => {

    return <>
    <Headers />
    <Outlet />
    <Footers />
    </>
})

export default AppLayout