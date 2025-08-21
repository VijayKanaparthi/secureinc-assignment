import React, { useEffect, useState } from "react"
import axios from "axios"
import Rating from "react-rating-stars-component"
import {
  Drawer,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Button,
  Pagination,
} from "@mui/material"

function App() {
  const [recipes, setRecipes] = useState([])
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(15)
  const [total, setTotal] = useState(0)
  const [selected, setSelected] = useState(null)

  useEffect(() => {
    axios
      .get(`http://localhost:5000/api/recipes?page=${page}&limit=${limit}`)
      .then((res) => {
        setRecipes(res.data.data)
        setTotal(res.data.total)
      })
      .catch(() => setRecipes([]))
  }, [page, limit])

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-4">🍲 Recipe Explorer</h1>
      {recipes.length === 0 && <p>No results found</p>}

      <Table>
        <TableHead>
          <TableRow>
            <TableCell>Title</TableCell>
            <TableCell>Cuisine</TableCell>
            <TableCell>Rating</TableCell>
            <TableCell>Total Time</TableCell>
            <TableCell>Serves</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {recipes.map((r) => (
            <TableRow key={r._id} hover onClick={() => setSelected(r)}>
              <TableCell>
                {r.title.length > 30 ? r.title.slice(0, 30) + "..." : r.title}
              </TableCell>
              <TableCell>{r.cuisine}</TableCell>
              <TableCell>
                <Rating value={r.rating || 0} edit={false} size={20} />
              </TableCell>
              <TableCell>{r.total_time} min</TableCell>
              <TableCell>{r.serves}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <Pagination
        count={Math.ceil(total / limit)}
        page={page}
        onChange={(e, val) => setPage(val)}
      />

      <Drawer
        anchor="right"
        open={!!selected}
        onClose={() => setSelected(null)}
      >
        {selected && (
          <div className="p-6 w-96">
            <h2 className="text-xl font-bold">{selected.title}</h2>
            <p className="text-gray-600">{selected.cuisine}</p>
            <p className="mt-2">{selected.description}</p>
            <p>Total Time: {selected.total_time} min</p>
            <p>Prep Time: {selected.prep_time} min</p>
            <p>Cook Time: {selected.cook_time} min</p>
            <h3 className="mt-4 font-bold">Nutrients</h3>
            <pre className="bg-gray-100 p-2 rounded">
              {JSON.stringify(selected.nutrients, null, 2)}
            </pre>
          </div>
        )}
      </Drawer>
    </div>
  )
}

export default App
