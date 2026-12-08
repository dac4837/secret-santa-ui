const MAX_LINK_LENGTH = 100;

export function isHttpUrl(value) {
    try {
        const { protocol } = new URL(value)
        return protocol === "http:" || protocol === "https:"
    } catch {
        return false
    }
}

export default function SantaList(props) {
    const { list, editable = false, onDelete } = props

    const listItems = list.map(item => {
        const linkText = item.link.length > MAX_LINK_LENGTH ? item.link.substring(0, MAX_LINK_LENGTH) + "..." : item.link

        const deleteButton = editable ? <button type="button" className="btn btn-danger" onClick={() => {onDelete(item.id)}}>delete</button> : <></>
        // Only http(s) links become anchors; anything else (e.g. javascript:) is shown as plain text
        const link = isHttpUrl(item.link)
            ? <a href={item.link} target="_blank" rel="noopener noreferrer"><p className="mb-1">{linkText}</p></a>
            : <p className="mb-1">{linkText}</p>
        return (
            <li className="list-group-item" key={item.id}>
                <div className="d-flex w-100 justify-content-between">{link}
                    {deleteButton}
                </div>
                <small>{item.notes}</small>
            </li>
        )
    })

    if(listItems.length === 0) {
        listItems.push(
            <li className="list-group-item" key="empty">
                No items yet!
            </li>
        )
    }

    return (
        <ul className="list-group">
            {listItems}
        </ul>
    )
}
