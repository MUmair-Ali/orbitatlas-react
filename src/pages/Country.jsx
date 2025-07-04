import { memo, useEffect, useMemo, useState, useTransition } from 'react'
import './styles/Country.css'
import { getCountries } from '../api/postApi'
import Loader from '../components/UI/Loader'
import CountryCard from '../components/UI/CountryCard'
import SearchFilter from '../components/UI/SearchFilter'

const Country = memo(() => {

    const [isPending, startTransition] = useTransition()
    const [countries, setCountries] = useState([])
    const [search, setSearch] = useState('')
    const [filter, setFilter] = useState('all')

    const searchedCountry = useMemo( () => countries.filter(currCountry => (search) ? currCountry.name.common.toLowerCase().includes(search.toLowerCase()) : currCountry), [countries, search])

     const filteredCountries = useMemo( () => searchedCountry.filter(currCountry => 
  filter === 'all' ? true : currCountry.region.toLowerCase() === filter.toLowerCase()
), [filter, searchedCountry])

    useEffect(() => {
        startTransition(async () => {
            const res = await getCountries()
            setCountries(res.data)
        })
    }, [])


    if(isPending) return <Loader />

    return (
        <section className='country-section'>
            <SearchFilter 
            search={search} 
            setSearch={setSearch}
            filter={filter}
            setFilter={setFilter}
            countries={countries}
            setCountries={setCountries}
             />
            <ul className='grid grid-four-cols'>
                {
                    filteredCountries.map(currCountry => <CountryCard country={currCountry} key={currCountry.cca3} />)
                }
            </ul>
        </section>
    )
})

export default Country