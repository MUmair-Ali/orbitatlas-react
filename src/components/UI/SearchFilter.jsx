import { memo, useCallback } from 'react'
import './styles/SearchFilter.css'

const SearchFilter = memo(({search, setSearch, filter, setFilter, countries, setCountries}) => {

    const sortCountries = useCallback((order) => {
        const sortOrder = [...countries].sort((a, b) => {
            return order === 'asc'? a.name.common.localeCompare(b.name.common) : b.name.common.localeCompare(a.name.common)
        })

        setCountries(sortOrder)
    }, [countries, setCountries])

    return <section className='section-searchFilter container'>
            <input
            className='container-card'
            type='text'
            placeholder='Search...'
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            />
            <button className='order-btn' onClick={() => sortCountries('asc')}>Asc</button>
            <button className='order-btn' onClick={() => sortCountries('desc')}>Desc</button>
            <select
            className='select-section'
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            >
            <option value='all'>All</option>
            <option value='Africa'>Africa</option>
            <option value='Americas'>Americas</option>
            <option value='Asia'>Asia</option>
            <option value='Europe'>Europe</option>
            <option value='Oceania'>Oceania</option>
            </select>
    </section>

})

export default SearchFilter