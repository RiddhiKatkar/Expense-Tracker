
const { useEffect, useMemo, useState } = React;

const DEFAULT_CATEGORIES = [
  'Food',
  'Transport',
  'Utilities',
  'Shopping',
  'Healthcare',
  'Entertainment',
  'Other',
];

const formatCurrency = (value) =>
  new Intl.NumberFormat(undefined, { style: 'currency', currency: 'INR' }).format(Number(value || 0));
const formatDate = (value) => {
  try {
    const d = new Date(value);
    return d.toLocaleDateString();
  } catch {
    return value;
  }
};

function useLocalStorage(key, initialValue) {
  const [storedValue, setStoredValue] = useState(() => {
    try {
      const item = window.localStorage.getItem(key);
      return item ? JSON.parse(item) : initialValue;
    } catch {
      return initialValue;
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(storedValue));
    } catch {
    
    }
  }, [key, storedValue]);

  return [storedValue, setStoredValue];
}


function App() {

  const [expenses, setExpenses] = useLocalStorage('expenses', []);

  const [editing, setEditing] = useState(null);
 
  const [filterCategory, setFilterCategory] = useState('All');

  const [searchQuery, setSearchQuery] = useState('');


  const filteredExpenses = useMemo(() => {
    return expenses
      .filter((e) => (filterCategory === 'All' ? true : e.category === filterCategory))
      .filter((e) =>
        searchQuery.trim()
          ? e.title.toLowerCase().includes(searchQuery.trim().toLowerCase())
          : true
      )
      .sort((a, b) => new Date(b.date) - new Date(a.date));
  }, [expenses, filterCategory, searchQuery]);


  const categorySummary = useMemo(() => {
    const totals = {};
    for (const e of expenses) {
      totals[e.category] = (totals[e.category] || 0) + Number(e.amount);
    }
    return totals;
  }, [expenses]);

  const grandTotal = useMemo(() => {
    return expenses.reduce((sum, e) => sum + Number(e.amount), 0);
  }, [expenses]);


  function addExpense(data) {
    const id = crypto.randomUUID ? crypto.randomUUID() : String(Date.now());
    setExpenses((prev) => [{ id, ...data }, ...prev]);
  }

 
  function updateExpense(id, data) {
    setExpenses((prev) => prev.map((e) => (e.id === id ? { ...e, ...data } : e)));
    setEditing(null);
  }


  function deleteExpense(id) {
    setExpenses((prev) => prev.filter((e) => e.id !== id));
    if (editing?.id === id) setEditing(null);
  }

  return React.createElement(
    'div',
    { className: 'grid' },

    React.createElement(
      'section',
      { className: 'card' },
      React.createElement('h2', null, editing ? 'Edit Expense' : 'Add Expense'),
      React.createElement(ExpenseForm, {
        categories: DEFAULT_CATEGORIES,
        onSave: (data) => (editing ? updateExpense(editing.id, data) : addExpense(data)),
        onCancelEdit: () => setEditing(null),
        defaultValue: editing,
      }),
      React.createElement('h2', null, 'Expenses'),
      React.createElement(Filters, {
        categories: DEFAULT_CATEGORIES,
        filterCategory,
        setFilterCategory,
        searchQuery,
        setSearchQuery,
      }),
      filteredExpenses.length === 0
        ? React.createElement('div', { className: 'empty' }, 'No expenses found')
        : React.createElement(ExpenseList, {
            items: filteredExpenses,
            onEdit: setEditing,
            onDelete: deleteExpense,
          })
    ),

    React.createElement(
      'aside',
      { className: 'card' },
      React.createElement('h2', null, 'Summary'),
      React.createElement(Summary, {
        categories: DEFAULT_CATEGORIES,
        categorySummary,
        grandTotal,
      })
    )
  );
}


function ExpenseForm({ categories, onSave, onCancelEdit, defaultValue }) {
  const [title, setTitle] = useState(defaultValue?.title || '');
  const [amount, setAmount] = useState(defaultValue?.amount ?? '');
  const [category, setCategory] = useState(defaultValue?.category || categories[0]);
  const [date, setDate] = useState(defaultValue?.date || new Date().toISOString().slice(0, 10));


  useEffect(() => {
    if (defaultValue) {
      setTitle(defaultValue.title || '');
      setAmount(defaultValue.amount ?? '');
      setCategory(defaultValue.category || categories[0]);
      setDate(defaultValue.date || new Date().toISOString().slice(0, 10));
    }
  }, [defaultValue, categories]);

  function reset() {
    setTitle('');
    setAmount('');
    setCategory(categories[0]);
    setDate(new Date().toISOString().slice(0, 10));
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (!title.trim()) {
      alert('Please enter a title');
      return;
    }
    const numericAmount = Number(amount);
    if (!numericAmount || numericAmount <= 0) {
      alert('Please enter a valid amount (> 0)');
      return;
    }

   
    onSave({
      title: title.trim(),
      amount: numericAmount,
      category,
      date,
    });
    reset();
  }

  return React.createElement(
    'form',
    { onSubmit: handleSubmit, className: 'inputs', autoComplete: 'off' },
    React.createElement(
      'label',
      null,
      'Title',
      React.createElement('input', {
        type: 'text',
        placeholder: 'e.g., Grocery shopping',
        value: title,
        onChange: (e) => setTitle(e.target.value),
        required: true,
      })
    ),
    React.createElement(
      'label',
      null,
      'Amount',
      React.createElement('input', {
        type: 'number',
        step: '0.01',
        min: '0',
        placeholder: 'e.g., 45.99',
        value: amount,
        onChange: (e) => setAmount(e.target.value),
        required: true,
      })
    ),
    React.createElement(
      'label',
      null,
      'Category',
      React.createElement(
        'select',
        {
          value: category,
          onChange: (e) => setCategory(e.target.value),
        },
        categories.map((c) => React.createElement('option', { key: c, value: c }, c))
      )
    ),
    React.createElement(
      'label',
      null,
      'Date',
      React.createElement('input', {
        type: 'date',
        value: date,
        onChange: (e) => setDate(e.target.value),
        required: true,
      })
    ),
    React.createElement(
      'div',
      { className: 'actions', style: { gridColumn: '1 / -1' } },
      React.createElement(
        'button',
        { type: 'submit', className: 'btn btn-primary' },
        defaultValue ? 'Save Changes' : 'Add Expense'
      ),
      defaultValue &&
        React.createElement(
          'button',
          {
            type: 'button',
            className: 'btn btn-warning',
            onClick: () => {
              onCancelEdit();
              reset();
            },
          },
          'Cancel Edit'
        )
    )
  );
}


function Filters({ categories, filterCategory, setFilterCategory, searchQuery, setSearchQuery }) {
  return React.createElement(
    'div',
    { className: 'filters' },
    React.createElement(
      'label',
      null,
      'Filter by Category',
      React.createElement(
        'select',
        { value: filterCategory, onChange: (e) => setFilterCategory(e.target.value) },
        React.createElement('option', { value: 'All' }, 'All'),
        categories.map((c) => React.createElement('option', { key: c, value: c }, c))
      )
    ),
    React.createElement(
      'label',
      null,
      'Search by Title',
      React.createElement('input', {
        type: 'text',
        placeholder: 'Type to search...',
        value: searchQuery,
        onChange: (e) => setSearchQuery(e.target.value),
      })
    )
  );
}

// List of expenses with edit/delete controls
function ExpenseList({ items, onEdit, onDelete }) {
  return React.createElement(
    'div',
    { className: 'list' },
    items.map((e) =>
      React.createElement(
        'div',
        { key: e.id, className: 'expense-item' },
        React.createElement(
          'div',
          null,
          React.createElement('div', null, e.title),
          React.createElement(
            'div',
            { className: 'expense-meta' },
            React.createElement('span', { className: 'amount' }, formatCurrency(e.amount)),
            React.createElement('span', null, e.category),
            React.createElement('span', null, formatDate(e.date))
          )
        ),
        React.createElement(
          'div',
          { className: 'actions' },
          React.createElement(
            'button',
            { className: 'btn', onClick: () => onEdit(e) },
            'Edit'
          ),
          React.createElement(
            'button',
            { className: 'btn btn-danger', onClick: () => onDelete(e.id) },
            'Delete'
          )
        )
      )
    )
  );
}

// Summary component: per-category and total
function Summary({ categories, categorySummary, grandTotal }) {
  return React.createElement(
    'div',
    { className: 'summary' },
    categories.map((c) =>
      React.createElement(
        'div',
        { key: c, className: 'row' },
        React.createElement('span', null, c),
        React.createElement('span', null, formatCurrency(categorySummary[c] || 0))
      )
    ),
    React.createElement(
      'div',
      { className: 'row total', style: { gridColumn: '1 / -1' } },
      React.createElement('span', null, 'Total'),
      React.createElement('span', null, formatCurrency(grandTotal))
    )
  );
}

// Mount the app
const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(React.createElement(App));

