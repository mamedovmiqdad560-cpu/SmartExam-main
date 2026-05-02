namespace SmartExam.Application.Services;

public class MathExpressionService
{
    private const double Tolerance = 0.001;

    public bool IsEqual(string expected, string actual)
    {
        try
        {
            var expectedVal = Evaluate(expected);
            var actualVal = Evaluate(actual);
            return Math.Abs(expectedVal - actualVal) <= Tolerance;
        }
        catch
        {
            // If math fails, check as plain text
            return string.Equals(Normalize(expected), Normalize(actual), StringComparison.OrdinalIgnoreCase);
        }
    }

    public string Normalize(string input)
    {
        if (string.IsNullOrWhiteSpace(input)) return "";
        return input.Replace(" ", "").Trim().ToLowerInvariant();
    }

    public double Evaluate(string expression)
    {
        var normalized = Normalize(expression);
        var tokens = Tokenize(normalized);
        var index = 0;
        var result = ParseExpression(tokens, ref index);
        if (index < tokens.Count)
            throw new Exception("Unexpected token at end");
        return result;
    }

    private double ParseExpression(List<string> tokens, ref int index)
    {
        var value = ParseTerm(tokens, ref index);
        while (index < tokens.Count && (tokens[index] == "+" || tokens[index] == "-"))
        {
            var op = tokens[index++];
            var nextTerm = ParseTerm(tokens, ref index);
            if (op == "+") value += nextTerm;
            else value -= nextTerm;
        }
        return value;
    }

    private double ParseTerm(List<string> tokens, ref int index)
    {
        var value = ParseFactor(tokens, ref index);
        while (index < tokens.Count && (tokens[index] == "*" || tokens[index] == "/"))
        {
            var op = tokens[index++];
            var nextFactor = ParseFactor(tokens, ref index);
            if (op == "*") value *= nextFactor;
            else value /= nextFactor;
        }
        return value;
    }

    private double ParseFactor(List<string> tokens, ref int index)
    {
        var value = ParseBase(tokens, ref index);
        while (index < tokens.Count && tokens[index] == "^")
        {
            index++; // Skip the ^ operator
            var nextFactor = ParseFactor(tokens, ref index); // Powers are right-associative
            value = Math.Pow(value, nextFactor);
        }
        return value;
    }

    private double ParseBase(List<string> tokens, ref int index)
    {
        if (index >= tokens.Count) throw new Exception("Unexpected end of expression");

        var token = tokens[index++];

        if (token == "-")
            return -ParseBase(tokens, ref index);
        if (token == "+")
            return ParseBase(tokens, ref index);

        if (token == "π" || token == "pi")
            return Math.PI;

        if (token == "√")
            return Math.Sqrt(ParseBase(tokens, ref index));

        if (token == "(")
        {
            var value = ParseExpression(tokens, ref index);
            if (index >= tokens.Count || tokens[index++] != ")")
                throw new Exception("Missing closing parenthesis");
            return value;
        }

        if (double.TryParse(token, out var number))
            return number;

        throw new Exception($"Unexpected token {token}");
    }

    private List<string> Tokenize(string expr)
    {
        var tokens = new List<string>();
        for (int i = 0; i < expr.Length; i++)
        {
            var c = expr[i];
            if ("+-*/^()√π".Contains(c))
            {
                tokens.Add(c.ToString());
            }
            else if (char.IsDigit(c) || c == '.')
            {
                var start = i;
                while (i + 1 < expr.Length && (char.IsDigit(expr[i + 1]) || expr[i + 1] == '.')) i++;
                tokens.Add(expr.Substring(start, i - start + 1));
            }
            else if (char.IsLetter(c))
            {
                var start = i;
                while (i + 1 < expr.Length && char.IsLetter(expr[i + 1])) i++;
                tokens.Add(expr.Substring(start, i - start + 1));
            }
        }
        return tokens;
    }
}
