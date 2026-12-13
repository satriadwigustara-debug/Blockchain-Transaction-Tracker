
import { useState } from 'react'
import { BrowserProvider, Contract } from 'ethers'
import { CONTRACT_ADDRESS, CONTRACT_ABI } from './contract'
import './App.css'

function App() {
  const [account, setAccount] = useState('')
  const [network, setNetwork] = useState('')
  const [transactions, setTransactions] = useState([])
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)

  const [type, setType] = useState('0')
  const [category, setCategory] = useState('')
  const [amount, setAmount] = useState('')
  const [description, setDescription] = useState('')
  const [receiptFile, setReceiptFile] = useState(null)

  async function connectWallet() {
    try {
      if (!window.ethereum) {
        alert('MetaMask belum terpasang!')
        return
      }

      const provider = new BrowserProvider(window.ethereum)
      await provider.send('eth_requestAccounts', [])
      const signer = await provider.getSigner()
      const address = await signer.getAddress()
      const networkInfo = await provider.getNetwork()

      if (networkInfo.chainId !== 11155111n) {
        alert('Silakan pindah ke jaringan Sepolia!')
        return
      }

      setAccount(address)
      setNetwork(networkInfo.chainId.toString())

      await loadTransactions(provider, address)
    } catch (error) {
      console.error(error)
      alert('Gagal menghubungkan MetaMask.')
    }
  }

  async function loadTransactions(provider, address) {
    try {
      setLoading(true)

      const contract = new Contract(
        CONTRACT_ADDRESS,
        CONTRACT_ABI,
        provider
      )

      const data = await contract.getMyTransactions({
        from: address
      })

      setTransactions(data)
    } catch (error) {
      console.error(error)
      alert('Gagal mengambil data transaksi.')
    } finally {
      setLoading(false)
    }
  }

  async function uploadToIPFS(file) {
    const formData = new FormData()
    formData.append('file', file)

    const response = await fetch('http://localhost:3001/upload', {
      method: 'POST',
      body: formData
    })

    const result = await response.json()

    if (!response.ok || !result.success) {
      throw new Error(result.error || 'Upload IPFS gagal.')
    }

    return result.cid
  }

  async function addTransaction() {
    if (!account) {
      alert('Hubungkan MetaMask terlebih dahulu!')
      return
    }

    if (!category.trim() || !amount || !description.trim()) {
      alert('Semua kolom harus diisi!')
      return
    }

    if (!Number.isSafeInteger(Number(amount)) || Number(amount) <= 0) {
      alert('Jumlah harus berupa angka bulat positif!')
      return
    }

    try {
      setSaving(true)

      const provider = new BrowserProvider(window.ethereum)
      const signer = await provider.getSigner()
      const networkInfo = await provider.getNetwork()

      if (networkInfo.chainId !== 11155111n) {
        throw new Error('Gunakan jaringan Sepolia!')
      }

      let receiptCID = ''

      if (receiptFile) {
        alert('Mengunggah bukti transaksi ke IPFS...')

        receiptCID = await uploadToIPFS(receiptFile)
        console.log('IPFS CID:', receiptCID)
      }

      const contract = new Contract(
        CONTRACT_ADDRESS,
        CONTRACT_ABI,
        signer
      )

      const tx = await contract.addTransaction(
        Number(type),
        category,
        amount,
        description,
        receiptCID
      )

      alert('Silakan konfirmasi transaksi di MetaMask.')

      await tx.wait()

      alert('Transaksi berhasil disimpan ke blockchain!')

      setCategory('')
      setAmount('')
      setDescription('')
      setReceiptFile(null)

      const fileInput = document.getElementById('receiptFile')
      if (fileInput) fileInput.value = ''

      await loadTransactions(provider, account)
    } catch (error) {
      console.error(error)
      alert(error.shortMessage || error.message || 'Transaksi gagal.')
    } finally {
      setSaving(false)
    }
  }

  function formatRupiah(value) {
    return 'Rp ' + Number(value).toLocaleString('id-ID')
  }

  const totalIncome = transactions
    .filter(tx => Number(tx.transactionType) === 0)
    .reduce((total, tx) => total + Number(tx.amount), 0)

  const totalExpense = transactions
    .filter(tx => Number(tx.transactionType) === 1)
    .reduce((total, tx) => total + Number(tx.amount), 0)

  return (
    <div className="app">
      <header className="header">
        <h1>Blockchain Transaction Tracker</h1>

        <button className="wallet-button" onClick={connectWallet}>
          {account
            ? `${account.slice(0, 6)}...${account.slice(-4)}`
            : 'Connect Wallet'}
        </button>
      </header>

      <main className="container">
        <h2>Dashboard</h2>
        <p>Monitor your transactions securely on the blockchain.</p>

        {account && (
          <div className="card">
            <h3>Wallet Connected</h3>
            <p>{account}</p>
            <p>Chain ID: {network}</p>
          </div>
        )}

        <section className="summary">
          <div className="card">
            <h3>Total Saldo</h3>
            <h2>{formatRupiah(totalIncome - totalExpense)}</h2>
          </div>

          <div className="card">
            <h3>Total Pemasukan</h3>
            <h2>{formatRupiah(totalIncome)}</h2>
          </div>

          <div className="card">
            <h3>Total Pengeluaran</h3>
            <h2>{formatRupiah(totalExpense)}</h2>
          </div>
        </section>

        <section className="card transaction">
          <h2>Tambah Transaksi</h2>

          <label>Jenis Transaksi</label>
          <select
            value={type}
            onChange={e => setType(e.target.value)}
          >
            <option value="0">Pemasukan</option>
            <option value="1">Pengeluaran</option>
          </select>

          <label>Kategori</label>
          <input
            type="text"
            placeholder="Contoh: Gaji, Belanja"
            value={category}
            onChange={e => setCategory(e.target.value)}
          />

          <label>Jumlah (Rupiah)</label>
          <input
            type="number"
            min="1"
            step="1"
            placeholder="Contoh: 500000"
            value={amount}
            onChange={e => setAmount(e.target.value)}
          />

          <label>Keterangan</label>
          <textarea
            placeholder="Masukkan keterangan transaksi"
            value={description}
            onChange={e => setDescription(e.target.value)}
          />

          <label>Bukti Transaksi (Foto/PDF)</label>
          <input
            id="receiptFile"
            type="file"
            accept="image/*,application/pdf"
            onChange={e => setReceiptFile(e.target.files[0] || null)}
          />

          {receiptFile && (
            <p>File dipilih: {receiptFile.name}</p>
          )}

          <button
            className="wallet-button"
            onClick={addTransaction}
            disabled={saving}
          >
            {saving ? 'Menyimpan...' : 'Simpan Transaksi'}
          </button>
        </section>

        <section className="card">
          <h2>Riwayat Transaksi</h2>

          {loading && <p>Memuat transaksi...</p>}

          {!loading && transactions.length === 0 && (
            <p>Belum ada transaksi.</p>
          )}

          {transactions.map((tx, index) => (
            <div className="transaction" key={index}>
              <h3>
                {Number(tx.transactionType) === 0
                  ? 'Pemasukan'
                  : 'Pengeluaran'}
              </h3>
              <p>Kategori: {tx.category}</p>
              <p>Jumlah: {formatRupiah(tx.amount)}</p>
              <p>Keterangan: {tx.description}</p>
              <p>ID Transaksi: {tx.id.toString()}</p>
              <p>
                CID IPFS: {tx.receiptCID || 'Tidak ada bukti'}
              </p>
              {tx.receiptCID && (
                <a
                  href={`https://gateway.pinata.cloud/ipfs/${tx.receiptCID}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  Lihat Bukti Transaksi
                </a>
              )}
            </div>
          ))}
        </section>
      </main>
    </div>
  )
}

export default App
