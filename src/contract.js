
export const CONTRACT_ADDRESS = "0xaa8b798c07dBE5D6342887eE0593202421ec2Bfc";

export const SEPOLIA_CHAIN_ID = "11155111";

export const CONTRACT_ABI = [
  "function addTransaction(uint8 _type, string _category, uint256 _amount, string _description, string _receiptCID) external",
  "function getMyTransactions() external view returns (tuple(uint256 id, address owner, uint8 transactionType, string category, uint256 amount, string description, uint256 timestamp, string receiptCID)[])",
  "function getTransaction(uint256 _index) external view returns (tuple(uint256 id, address owner, uint8 transactionType, string category, uint256 amount, string description, uint256 timestamp, string receiptCID))",
  "function getTransactionCount() external view returns (uint256)",
  "function contractOwner() external view returns (address)",
  "function paused() external view returns (bool)",
  "event TransactionAdded(uint256 indexed id, address indexed owner, uint8 transactionType, string category, uint256 amount, string description, uint256 timestamp, string receiptCID)"
];
